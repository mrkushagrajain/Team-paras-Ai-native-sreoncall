// Cross-incident correlation — fires unprompted the instant the SET of open incidents changes,
// nobody clicks "find related incidents". Same "fires on real state change" placement as
// postmortem.js's resolve-triggered generation, wired into detector.js's tick() right after
// recheckOpenIncidents.
//
// This is the Command Center's load-bearing AI-native reasoning: noticing when two or more
// concurrently-open incidents might share a root cause is a judgment that doesn't exist anywhere
// else in this codebase today — delete this module and the Command Center is just a re-skinned
// incident list with nothing else left, exactly the gate CLAUDE.md applies everywhere here.
//
// Discipline mirrors postmortem.js exactly: the model synthesizes ONLY across each incident's
// already-audited store.getHead() data (service, status, latest hypothesis, evidence) — it never
// issues a fresh query of its own. No new "evidence" is invented at this layer.

const fs = require("fs");
const path = require("path");

const store = require("./store");
const llm = require("./llm-client");
const cfg = require("../config/detection.json");

const REPO_ROOT = path.join(__dirname, "..", "..");
const CORRELATION_PATH = path.join(__dirname, "..", "data", "correlation.json");

const MIN_COOLDOWN_MS = 45 * 1000;
const MAX_GROUPS = 5;
const MAX_EVIDENCE_CHARS = 300;
const MAX_SUMMARY_CHARS = 240;

let lastCorrelatedOpenIdsKey = null;
let lastRunAt = 0;

const CORRELATION_TOOL = {
  name: "submit_correlation",
  description:
    "Submit cross-incident correlation analysis for the currently open incidents. Only use " +
    "information given in the incident summaries below — never invent evidence. Name specific " +
    "incident IDs in shared_cause_summary (e.g. \"payment suspected shared cause across inc-a1b2 " +
    "+ inc-c3d4\") — never generic phrasing like 'some incidents may be related'.",
  parameters: {
    type: "object",
    properties: {
      groups: {
        type: "array",
        description: "Groups of 2+ incidents suspected to share a root cause. Empty if none.",
        items: {
          type: "object",
          properties: {
            incident_ids: { type: "array", items: { type: "string" }, minItems: 2 },
            shared_cause_summary: {
              type: "string",
              description: "Must name the specific incident IDs involved, concretely.",
            },
            cited_evidence: {
              type: "array",
              items: { type: "string" },
              description: "Each entry must reference an actual hypothesis/evidence field from the incidents given.",
            },
          },
          required: ["incident_ids", "shared_cause_summary", "cited_evidence"],
        },
      },
      independent_note: {
        type: "string",
        description: "If incidents look unrelated/independently investigated, say so plainly here instead of forcing a group.",
      },
    },
    required: ["groups", "independent_note"],
  },
};

function summarizeIncidentForPrompt(id) {
  const head = store.getHead(id);
  if (!head) return null;
  const hyp = head.latest_hypothesis;
  return {
    id,
    service: head.service,
    status: head.status,
    hypothesis: hyp
      ? {
          headline: hyp.headline,
          root_cause: hyp.root_cause,
          confidence: hyp.confidence,
          affected_service: hyp.affected_service,
          evidence: (hyp.evidence || []).map((e) => ({
            claim: e.claim,
            source: e.source,
            observed_value: e.observed_value,
          })),
        }
      : null,
  };
}

function truncate(str, max) {
  if (typeof str !== "string") return str;
  return str.length > max ? str.slice(0, max - 1) + "…" : str;
}

// Code-level caps, enforced regardless of what the model returns — a verbose completion can't
// dump an unbounded wall of text into the Command Center's progressive-disclosure headline area.
function capOutput(result) {
  const groups = (result.groups || []).slice(0, MAX_GROUPS).map((g) => ({
    incident_ids: g.incident_ids || [],
    shared_cause_summary: truncate(g.shared_cause_summary, MAX_SUMMARY_CHARS),
    cited_evidence: (g.cited_evidence || []).slice(0, 5).map((e) => truncate(e, MAX_EVIDENCE_CHARS)),
  }));
  return {
    groups,
    independent_note: truncate(result.independent_note, MAX_SUMMARY_CHARS),
  };
}

function persist(record) {
  fs.mkdirSync(path.dirname(CORRELATION_PATH), { recursive: true });
  fs.writeFileSync(CORRELATION_PATH, JSON.stringify(record, null, 2));
}

function loadLatest() {
  try {
    return JSON.parse(fs.readFileSync(CORRELATION_PATH, "utf8"));
  } catch {
    return null;
  }
}

// Called from detector.js's tick() with the current open-incident-id list every tick. Only
// actually runs the LLM call when the SET changed since the last run and a cooldown has elapsed —
// mirrors postmortem.js's "fires on real state change" pattern, not a timer or a click, but also
// guards against thrash if the open set flaps rapidly (resolve + reopen within seconds).
async function maybeCorrelate(openIncidentIds) {
  const ids = [...openIncidentIds].sort();
  const key = ids.join(",");

  if (ids.length < 2) {
    lastCorrelatedOpenIdsKey = key; // remember we've seen this (sub-2) state, nothing to correlate
    return null;
  }
  if (key === lastCorrelatedOpenIdsKey) return null; // set hasn't actually changed
  if (Date.now() - lastRunAt < MIN_COOLDOWN_MS) return null; // cooldown — avoid thrash on rapid flap

  const summaries = ids.map(summarizeIncidentForPrompt).filter(Boolean);
  if (summaries.length < 2) return null;

  const system =
    "You analyze currently-open incidents for shared root causes. Use ONLY the incident " +
    "summaries given — never invent evidence or query anything yourself. A conclusion of 'no " +
    "shared cause, investigated independently' is a valid and useful result; don't force a " +
    "correlation that isn't supported by what's actually in the summaries.";
  const userMsg =
    `${summaries.length} incidents are currently open:\n\n` +
    JSON.stringify(summaries, null, 2) +
    "\n\nCall submit_correlation with your analysis.";

  lastRunAt = Date.now();
  lastCorrelatedOpenIdsKey = key;

  let call;
  try {
    const { tool_calls } = await llm.chatWithTools({
      system,
      messages: [{ role: "user", content: userMsg }],
      tools: [CORRELATION_TOOL],
      toolChoice: { name: "submit_correlation" },
    });
    call = tool_calls && tool_calls[0];
  } catch (err) {
    persist({ generated_at: new Date().toISOString(), open_incident_ids: ids, error: String(err.message || err) });
    return null;
  }
  if (!call) return null;

  const capped = capOutput(call.arguments);
  const record = {
    generated_at: new Date().toISOString(),
    open_incident_ids: ids,
    ...capped,
  };
  persist(record);
  return record;
}

module.exports = { maybeCorrelate, loadLatest };
