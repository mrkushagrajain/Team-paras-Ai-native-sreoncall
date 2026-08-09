// Append-only JSONL audit trail, one file per incident, plus a folded "head" snapshot that is
// always derived from the log via a pure reducer (foldEvent) — never hand-edited independently —
// so there's no way for "current status" to drift from "what actually happened." This is the
// data every evidence citation, every Q&A answer, and every postmortem sentence traces back to.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DATA_DIR = path.join(__dirname, "..", "data");
const INCIDENTS_DIR = path.join(DATA_DIR, "incidents");
const INDEX_PATH = path.join(DATA_DIR, "index.json");
const BASELINE_PATH = path.join(DATA_DIR, "baseline.json");

fs.mkdirSync(INCIDENTS_DIR, { recursive: true });

function newIncidentId() {
  return "inc-" + Date.now().toString(36) + "-" + crypto.randomBytes(2).toString("hex");
}

function jsonlPath(id) {
  return path.join(INCIDENTS_DIR, `${id}.jsonl`);
}
function headPath(id) {
  return path.join(INCIDENTS_DIR, `${id}.json`);
}

function readIndex() {
  if (!fs.existsSync(INDEX_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(INDEX_PATH, "utf8"));
  } catch {
    return {};
  }
}
function writeIndex(idx) {
  fs.writeFileSync(INDEX_PATH, JSON.stringify(idx, null, 2));
}

// Pure reducer: given the current head and one new event, returns the next head. This is the
// single source of truth for what "current state" means — the head file on disk is always
// exactly what you'd get by replaying the whole jsonl through this function from an empty head.
function foldEvent(head, event) {
  const next = { ...head, updated_at: event.ts, seq: event.seq };
  switch (event.type) {
    case "detected":
      return {
        ...next,
        status: "open",
        service: event.signal.service,
        container_name: event.signal.container_name || null,
        signal_type: event.signal.signal_type,
        detected: event.signal,
        hypotheses: [],
        latest_hypothesis: null,
        proposals: [],
        recovery_checks: [],
        postmortem_path: null,
      };
    case "status_change":
      return { ...next, status: event.to };
    case "hypothesis": {
      const hyp = {
        ts: event.ts,
        turn: event.turn,
        headline: event.headline,
        confidence: event.confidence,
        root_cause: event.root_cause,
        affected_service: event.affected_service,
        evidence: event.evidence,
        recommended_actions: event.recommended_actions,
        contradicts_previous: !!event.contradicts_previous,
        revision_note: event.revision_note || null,
      };
      return {
        ...next,
        hypotheses: [...(head.hypotheses || []), hyp],
        latest_hypothesis: hyp,
      };
    }
    case "proposal_created":
      return { ...next, proposals: [...(head.proposals || []), event.proposal] };
    case "proposal_edited":
    case "proposal_approved":
    case "proposal_rejected":
    case "action_executed": {
      const proposals = (head.proposals || []).map((p) =>
        p.id === event.proposal_id ? { ...p, ...event.patch } : p
      );
      return { ...next, proposals };
    }
    case "recovery_check":
      return { ...next, recovery_checks: [...(head.recovery_checks || []), event] };
    case "postmortem_generated":
      // Keeps the full structured postmortem on the head, not just its markdown path — lets
      // readers (e.g. learning.js) fall back to a real cited root cause for incidents that
      // resolved via recovery_check before the RCA loop ever called submit_hypothesis, instead
      // of treating "no hypothesis" as "no analysis exists at all."
      return { ...next, postmortem_path: event.path, postmortem: event.postmortem || null };
    default:
      return next; // tool_call / assistant_text are trace-only, not folded into the head
  }
}

function appendEvent(id, partialEvent) {
  const head = getHead(id) || { id, seq: 0 };
  const seq = (head.seq || 0) + 1;
  const event = { seq, ts: new Date().toISOString(), ...partialEvent };
  fs.appendFileSync(jsonlPath(id), JSON.stringify(event) + "\n");
  const nextHead = foldEvent(head, event);
  fs.writeFileSync(headPath(id), JSON.stringify(nextHead, null, 2));

  const idx = readIndex();
  idx[id] = {
    id,
    status: nextHead.status,
    service: nextHead.service,
    signal_type: nextHead.signal_type,
    updated_at: nextHead.updated_at,
    created_at: idx[id]?.created_at || nextHead.updated_at,
    headline: nextHead.latest_hypothesis?.headline || null,
  };
  writeIndex(idx);

  return event;
}

function createIncident(signal) {
  const id = newIncidentId();
  appendEvent(id, { type: "detected", signal });
  return getHead(id);
}

function getHead(id) {
  if (!fs.existsSync(headPath(id))) return null;
  try {
    return JSON.parse(fs.readFileSync(headPath(id), "utf8"));
  } catch {
    return null;
  }
}

function getTrace(id) {
  if (!fs.existsSync(jsonlPath(id))) return [];
  return fs
    .readFileSync(jsonlPath(id), "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

function listIncidents({ status, service, limit } = {}) {
  const idx = readIndex();
  let rows = Object.values(idx).sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1));
  if (status) rows = rows.filter((r) => r.status === status);
  if (service) rows = rows.filter((r) => r.service === service);
  if (limit) rows = rows.slice(0, limit);
  return rows;
}

function getOpenIncidentIds() {
  return listIncidents().filter((r) => ["open", "investigating", "awaiting_approval", "monitoring"].includes(r.status)).map((r) => r.id);
}

// --- Baseline persistence (per (service, signal) EWMA mean/stddev) ---

function loadBaseline() {
  if (!fs.existsSync(BASELINE_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(BASELINE_PATH, "utf8"));
  } catch {
    return {};
  }
}

function saveBaseline(baseline) {
  fs.writeFileSync(BASELINE_PATH, JSON.stringify(baseline, null, 2));
}

module.exports = {
  newIncidentId,
  createIncident,
  appendEvent,
  getHead,
  getTrace,
  listIncidents,
  getOpenIncidentIds,
  loadBaseline,
  saveBaseline,
};
