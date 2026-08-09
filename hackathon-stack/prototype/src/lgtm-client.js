// Observability client for the shared hackathon LGTM stack (Mimir/Loki/Tempo).
// Starts from starter/lgtm-client.js verbatim (same 4 functions, same behavior) and adds
// ONE new function — queryMetricRange — needed for baseline history the instant query can't
// give. No dependencies — Node 22+ built-in fetch.
//
// This file is READ-ONLY against the observability stack, always. It has no write/mute/delete
// capability of any kind, on purpose: the detector's evidence source must never be something
// an incident "resolution" could tamper with.

const MIMIR_URL = process.env.MANAGED_MIMIR_URL || "http://10.10.1.139:9009";
const LOKI_URL = process.env.MANAGED_LOKI_URL || "http://10.10.1.139:3100";
const TEMPO_URL = process.env.MANAGED_TEMPO_URL || "http://10.10.1.139:3200";
const ORG_ID = process.env.MANAGED_LGTM_ORG_ID || "hackathon";

const headers = { "X-Scope-OrgID": ORG_ID };

async function queryMetric(promql) {
  const url = `${MIMIR_URL}/prometheus/api/v1/query?query=${encodeURIComponent(promql)}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`Mimir query failed: ${res.status} ${await res.text()}`);
  return res.json();
}

// New: range query, needed for EWMA baseline history over the last N minutes at a fixed step.
// Same endpoint family as queryMetric, just /query_range instead of /query.
async function queryMetricRange(promql, sinceMinutes = 15, stepSeconds = 15) {
  const end = Math.floor(Date.now() / 1000);
  const start = end - sinceMinutes * 60;
  const url =
    `${MIMIR_URL}/prometheus/api/v1/query_range?query=${encodeURIComponent(promql)}` +
    `&start=${start}&end=${end}&step=${stepSeconds}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`Mimir range query failed: ${res.status} ${await res.text()}`);
  return res.json();
}

async function listMetricNames() {
  const res = await fetch(`${MIMIR_URL}/prometheus/api/v1/label/__name__/values`, { headers });
  if (!res.ok) throw new Error(`Mimir label query failed: ${res.status}`);
  return res.json();
}

// New: generic label-values lookup, used by discovery.js to find real service_name /
// container_name values instead of guessing them.
async function listLabelValues(labelName) {
  const url = `${MIMIR_URL}/prometheus/api/v1/label/${encodeURIComponent(labelName)}/values`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`Mimir label values query failed: ${res.status}`);
  return res.json();
}

async function queryLogs(logqlSelector, sinceMinutes = 10) {
  const start = (Date.now() - sinceMinutes * 60 * 1000) * 1e6; // ns
  const url = `${LOKI_URL}/loki/api/v1/query_range?query=${encodeURIComponent(logqlSelector)}&start=${start}&limit=20`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`Loki query failed: ${res.status} ${await res.text()}`);
  return res.json();
}

async function searchTraces(tagFilter, limit = 5) {
  const url = `${TEMPO_URL}/api/search?tags=${encodeURIComponent(tagFilter)}&limit=${limit}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`Tempo search failed: ${res.status} ${await res.text()}`);
  return res.json();
}

// New: full trace by ID. searchTraces only returns per-trace summaries (root service, duration)
// with no span detail; this returns the complete OTLP-shaped batches (resource.attributes +
// spans with spanId/parentSpanId), needed to walk parent->child spans across service.name
// boundaries and derive real, citable service-to-service call edges (topology.js). GET only,
// same read-only contract as every other function in this file.
async function getTraceById(traceId) {
  const res = await fetch(`${TEMPO_URL}/api/traces/${encodeURIComponent(traceId)}`, { headers });
  if (!res.ok) throw new Error(`Tempo trace fetch failed: ${res.status} ${await res.text()}`);
  return res.json();
}

module.exports = {
  queryMetric,
  queryMetricRange,
  listMetricNames,
  listLabelValues,
  queryLogs,
  searchTraces,
  getTraceById,
};
