// Plain node:http JSON API + static file serving for the dashboard. No framework, no dev server
// at demo time — the dashboard itself is a React+Vite+TS app built once (`frontend/`, see its
// README) into `frontend/dist/`, and this file just serves that pre-built bundle statically, the
// same "thinnest possible layer" role it had over the old single-file dashboard.html.

const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const store = require("./store");
const actions = require("./actions");
const qa = require("./qa");
const topology = require("./topology");
const correlate = require("./correlate");
const lgtm = require("./lgtm-client");
const cfg = require("../config/detection.json");

const PORT = process.env.DASHBOARD_PORT || 4477;
const PUBLIC_DIR = path.join(__dirname, "..", "frontend", "dist");

const MIME_TYPES = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { "content-type": "application/json", "content-length": Buffer.byteLength(body) });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => (data += chunk));
    req.on("end", () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

function serveStatic(res, filePath, contentType) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("not found");
      return;
    }
    res.writeHead(200, { "content-type": contentType });
    res.end(data);
  });
}

// Serves the exact requested asset out of frontend/dist (e.g. /assets/index-xxxx.js) if it
// exists; anything else (including "/" and client-side routes) falls back to index.html, since
// this is a single-page app with no server-side routing of its own.
function serveSpa(res, pathname) {
  const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, "");
  const requested = path.join(PUBLIC_DIR, safePath);
  const ext = path.extname(requested);

  if (ext && requested.startsWith(PUBLIC_DIR) && fs.existsSync(requested) && fs.statSync(requested).isFile()) {
    return serveStatic(res, requested, MIME_TYPES[ext] || "application/octet-stream");
  }
  return serveStatic(res, path.join(PUBLIC_DIR, "index.html"), "text/html");
}

async function handleApi(req, res, url) {
  const parts = url.pathname.split("/").filter(Boolean); // e.g. ["api","incidents",":id","proposals",":pid","approve"]

  try {
    if (req.method === "GET" && parts.length === 2 && parts[1] === "incidents") {
      const status = url.searchParams.get("status") || undefined;
      const service = url.searchParams.get("service") || undefined;
      return sendJson(res, 200, store.listIncidents({ status, service }));
    }

    if (req.method === "GET" && parts.length === 3 && parts[1] === "incidents") {
      const head = store.getHead(parts[2]);
      if (!head) return sendJson(res, 404, { error: "not found" });
      return sendJson(res, 200, head);
    }

    if (req.method === "GET" && parts.length === 4 && parts[1] === "incidents" && parts[3] === "trace") {
      return sendJson(res, 200, store.getTrace(parts[2]));
    }

    if (req.method === "PATCH" && parts.length === 5 && parts[1] === "incidents" && parts[3] === "proposals") {
      const body = await readBody(req);
      const updated = actions.editProposal(parts[2], parts[4], body.payload, body.note);
      return sendJson(res, 200, updated);
    }

    if (
      req.method === "POST" &&
      parts.length === 6 &&
      parts[1] === "incidents" &&
      parts[3] === "proposals" &&
      parts[5] === "approve"
    ) {
      const body = await readBody(req).catch(() => ({}));
      const result = await actions.approveProposal(parts[2], parts[4], (body && body.approved_by) || "human");
      return sendJson(res, 200, result);
    }

    if (
      req.method === "POST" &&
      parts.length === 6 &&
      parts[1] === "incidents" &&
      parts[3] === "proposals" &&
      parts[5] === "reject"
    ) {
      const body = await readBody(req).catch(() => ({}));
      actions.rejectProposal(parts[2], parts[4], body && body.note, (body && body.rejected_by) || "human");
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === "POST" && parts.length === 4 && parts[1] === "incidents" && parts[3] === "ask") {
      const body = await readBody(req);
      const answer = await qa.ask(parts[2], body.question);
      return sendJson(res, 200, { answer });
    }

    // Live service-dependency graph, sampled from real Tempo traces — see topology.js. Triggers
    // a refresh only if the cache is stale, same ensureFresh pattern discovery.js uses elsewhere.
    if (req.method === "GET" && parts.length === 2 && parts[1] === "topology") {
      const snapshot = await topology.ensureFresh(cfg.topology_refresh_ms);
      return sendJson(res, 200, snapshot);
    }

    // Thin read-only passthrough used by the Topology view's edge-citation modal, so a cited
    // sample_trace_id can be independently re-fetched and its parent/child span chain verified,
    // not just trusted as a string. Same GET-only contract as every lgtm-client.js call.
    if (req.method === "GET" && parts.length === 4 && parts[1] === "trace" && parts[3] === "raw") {
      const trace = await lgtm.getTraceById(parts[2]);
      return sendJson(res, 200, trace);
    }

    // Command Center rollup — already-real data (open incidents, pending approvals, topology
    // health) plus the latest cross-incident correlation output. No new numbers invented here.
    if (req.method === "GET" && parts.length === 2 && parts[1] === "command-center") {
      const openIncidents = store.listIncidents().filter((r) =>
        ["open", "investigating", "awaiting_approval", "monitoring"].includes(r.status)
      );
      const awaitingApprovalCount = openIncidents.filter((r) => r.status === "awaiting_approval").length;

      // Recently agent-activated learned signals: scan each incident's own trace for the
      // learning_updated{activated:true} event scripts/activate-alert-rule.js appends on the
      // source incident when a human promotes a proposal — same event, no new event type.
      const activatedEvents = [];
      for (const row of store.listIncidents()) {
        for (const ev of store.getTrace(row.id)) {
          if (ev.type === "learning_updated" && ev.activated) {
            activatedEvents.push({ incident_id: row.id, ts: ev.ts, activated_signal: ev.activated_signal });
          }
        }
      }
      activatedEvents.sort((a, b) => new Date(b.ts) - new Date(a.ts));

      const topologySnapshot = topology.getSnapshot();
      const unhealthyCount = (topologySnapshot.nodes || []).filter((n) => n.health !== "nominal").length;

      return sendJson(res, 200, {
        correlation: correlate.loadLatest(),
        open_incidents: openIncidents,
        awaiting_approval_count: awaitingApprovalCount,
        recently_activated_signals: activatedEvents.slice(0, 5),
        topology_summary: {
          node_count: (topologySnapshot.nodes || []).length,
          unhealthy_count: unhealthyCount,
        },
      });
    }

    sendJson(res, 404, { error: "no such route" });
  } catch (err) {
    sendJson(res, 500, { error: String(err.message || err) });
  }
}

function start() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    if (url.pathname.startsWith("/api/")) {
      handleApi(req, res, url);
      return;
    }
    return serveSpa(res, url.pathname);
  });
  server.listen(PORT, () => {
    console.log(`[dashboard] http://localhost:${PORT}`);
  });
  return server;
}

module.exports = { start, PORT };
