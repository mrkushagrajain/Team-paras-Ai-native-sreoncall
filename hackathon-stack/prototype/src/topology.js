// Live service-dependency topology, derived from real Tempo trace data — never a static diagram.
//
// Confirmed live before writing this: Mimir has no dedicated service-graph-processor metrics
// (only traces_span_metrics_* exist, and their label set carries no caller/callee peer-service
// label), so a dependency graph cannot be built from metric aggregates alone. The only honest way
// to get one is to walk real trace spans and match parentSpanId across service.name boundaries —
// this module samples a handful of recent traces per known service, fetches each in full via
// lgtm.getTraceById, and aggregates genuine cross-service call edges, each one still citable back
// to the exact trace ID that proved it exists.
//
// Health per node reuses the detector's own incident state (store.listIncidents) as the single
// source of truth, instead of computing a second, possibly-disagreeing judgment from raw metrics.
//
// The "active investigation" overlay is the AI-native part: for each currently open incident with
// a hypothesis, the services that hypothesis/evidence actually implicates are marked on the graph.
// Delete the RCA agent's own reasoning and there is no overlay left — just a bare health map, same
// "nothing left" test CLAUDE.md's AI-native gate applies everywhere else in this codebase.
//
// Pure read+aggregate module, same isolation as discovery.js: never requires actions.js, never
// writes config/activated-signals.json, never proposes or executes anything.

const lgtm = require("./lgtm-client");
const discovery = require("./discovery");
const store = require("./store");
const cfg = require("../config/detection.json");

const OPEN_STATUSES = ["open", "investigating", "awaiting_approval", "monitoring"];

let cache = {
  nodes: [],
  edges: [],
  lastRefreshed: 0,
  lastError: null,
};

function serviceNameOf(batch) {
  const attr = (batch.resource && batch.resource.attributes ? batch.resource.attributes : []).find(
    (a) => a.key === "service.name"
  );
  return (attr && attr.value && attr.value.stringValue) || null;
}

// Walks one full trace's batches/spans, returns cross-service edges found in it — each tagged
// with the trace ID that proved it (for citation) and the span name (for a human-readable label).
// Same walk validated live against the real stack before this module was written.
function edgesFromTrace(traceId, traceBody) {
  const batches = traceBody.batches || [];
  const spanById = {};
  const serviceBySpanId = {};
  for (const batch of batches) {
    const svc = serviceNameOf(batch);
    for (const scopeSpan of batch.scopeSpans || []) {
      for (const span of scopeSpan.spans || []) {
        spanById[span.spanId] = span;
        serviceBySpanId[span.spanId] = svc;
      }
    }
  }
  const edges = [];
  for (const spanId of Object.keys(spanById)) {
    const span = spanById[spanId];
    if (!span.parentSpanId) continue;
    const parentSvc = serviceBySpanId[span.parentSpanId];
    const childSvc = serviceBySpanId[spanId];
    if (parentSvc && childSvc && parentSvc !== childSvc) {
      edges.push({ from: parentSvc, to: childSvc, span_name: span.name, trace_id: traceId });
    }
  }
  return edges;
}

async function sampleEdgesForService(svc, sampleSize) {
  try {
    const search = await lgtm.searchTraces(`service.name=${svc}`, sampleSize);
    const traces = search.traces || [];
    const found = [];
    for (const t of traces) {
      try {
        const body = await lgtm.getTraceById(t.traceID);
        found.push(...edgesFromTrace(t.traceID, body));
      } catch {
        // one trace failing to fetch shouldn't blank the whole sample for this service — skip it
      }
    }
    return found;
  } catch {
    return []; // no traces for this service yet — a real absence, not something to fake data over
  }
}

function healthOf(serviceName) {
  const rows = store.listIncidents({ service: serviceName });
  if (rows.some((r) => OPEN_STATUSES.includes(r.status))) return "critical";
  const recentlyResolved = rows.find(
    (r) => r.status === "resolved" && Date.now() - new Date(r.updated_at).getTime() < 60 * 60 * 1000
  );
  if (recentlyResolved) return "recovering";
  return "nominal";
}

// Builds service_name -> [{incident_id, cited_evidence}] purely from what's already on each open
// incident's own stored hypothesis — no new queries, no invented insight. An incident with no
// hypothesis yet (still investigating) contributes nothing until it actually has one.
function activeInvestigationOverlay() {
  const overlay = new Map();
  const knownServices = discovery.getCache().serviceNames || [];

  for (const row of store.listIncidents()) {
    if (!OPEN_STATUSES.includes(row.status)) continue;
    const head = store.getHead(row.id);
    const hyp = head && head.latest_hypothesis;
    if (!hyp) continue;

    const implicated = new Set();
    if (head.service) implicated.add(head.service);
    if (hyp.affected_service) implicated.add(hyp.affected_service);
    for (const ev of hyp.evidence || []) {
      if (ev.source !== "trace") continue;
      const haystack = `${ev.query_or_selector || ""} ${ev.observed_value || ""} ${ev.claim || ""}`;
      for (const svc of knownServices) {
        if (haystack.includes(svc)) implicated.add(svc);
      }
    }

    for (const svc of implicated) {
      const list = overlay.get(svc) || [];
      list.push({ incident_id: row.id, cited_evidence: hyp.headline });
      overlay.set(svc, list);
    }
  }
  return overlay;
}

async function refresh() {
  try {
    await discovery.ensureFresh(cfg.discovery_refresh_ms);
    const services = discovery.getCache().serviceNames || [];
    const sampleSize = cfg.topology_trace_sample_size || 3;

    const edgeLists = await Promise.all(services.map((svc) => sampleEdgesForService(svc, sampleSize)));
    const rawEdges = edgeLists.flat();

    // Aggregate raw per-trace edges into one edge per (from,to) pair, keeping one representative
    // trace ID + span name per edge so the UI can cite/open a real trace, not just a count.
    const edgeMap = new Map();
    for (const e of rawEdges) {
      const key = `${e.from}->${e.to}`;
      const existing = edgeMap.get(key);
      if (existing) {
        existing.call_count += 1;
      } else {
        edgeMap.set(key, {
          from: e.from,
          to: e.to,
          call_count: 1,
          sample_span_name: e.span_name,
          sample_trace_id: e.trace_id,
        });
      }
    }

    const nodeSet = new Set(services);
    for (const e of edgeMap.values()) {
      nodeSet.add(e.from);
      nodeSet.add(e.to);
    }

    const overlay = activeInvestigationOverlay();
    const nodes = [...nodeSet].map((name) => ({
      id: name,
      health: healthOf(name),
      on_active_investigation: overlay.get(name) || null,
    }));

    const edges = [...edgeMap.values()].map((e) => ({
      ...e,
      on_active_investigation: overlay.has(e.from) || overlay.has(e.to)
        ? [...(overlay.get(e.from) || []), ...(overlay.get(e.to) || [])]
        : null,
    }));

    cache = { nodes, edges, lastRefreshed: Date.now(), lastError: null };
  } catch (err) {
    // Keep the previous (possibly stale-but-good) cache rather than wiping it, same reasoning as
    // discovery.js — a transient blip shouldn't blank the whole topology view.
    cache = { ...cache, lastError: String(err.message || err) };
  }
  return cache;
}

async function ensureFresh(maxAgeMs) {
  const stale = cache.lastRefreshed === 0 || Date.now() - cache.lastRefreshed > maxAgeMs;
  if (stale) await refresh();
  return cache;
}

function getSnapshot() {
  return cache;
}

module.exports = { refresh, ensureFresh, getSnapshot };
