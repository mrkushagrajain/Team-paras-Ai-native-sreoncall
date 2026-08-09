// Fires unprompted the instant an incident's status becomes "resolved" — nobody clicks
// "Generate Report". One forced tool call, no investigation tools, instructed that every
// sentence must cite a [seq N] line from the stored trace so the postmortem can't drift into
// generic SRE prose disconnected from what actually happened.

const fs = require("fs");
const path = require("path");

const store = require("./store");
const llm = require("./llm-client");
const { summarizeTraceForPrompt } = require("./trace-format");

const REPO_ROOT = path.join(__dirname, "..", "..");

const POSTMORTEM_TOOL = {
  name: "submit_postmortem",
  description: "Submit the final postmortem for a resolved incident. Every field must cite [seq N] lines from the trace — never invent detail the trace doesn't support.",
  parameters: {
    type: "object",
    properties: {
      title: { type: "string" },
      timeline: {
        type: "array",
        items: {
          type: "object",
          properties: {
            seq: { type: "number" },
            ts: { type: "string" },
            summary: { type: "string" },
          },
          required: ["seq", "summary"],
        },
      },
      root_cause: { type: "string" },
      impact: { type: "string" },
      evidence_citations: {
        type: "array",
        items: {
          type: "object",
          properties: {
            claim: { type: "string" },
            seq_ref: { type: "number" },
          },
          required: ["claim", "seq_ref"],
        },
      },
      detection_to_resolution_seconds: { type: "number" },
      action_taken: { type: "string" },
      follow_ups: { type: "array", items: { type: "string" } },
    },
    required: ["title", "timeline", "root_cause", "impact", "evidence_citations", "action_taken"],
  },
};

function renderPostmortemMarkdown(incidentId, head, pm) {
  const lines = [
    `# Postmortem: ${pm.title || incidentId}`,
    "",
    `**Incident:** ${incidentId} · **Service:** ${head.service} · **Detection→Resolution:** ${pm.detection_to_resolution_seconds ?? "unknown"}s`,
    "",
    "## Timeline",
    ...(pm.timeline || []).map((t) => `- [seq ${t.seq}]${t.ts ? ` ${t.ts}` : ""} ${t.summary}`),
    "",
    "## Root cause",
    pm.root_cause || "(not recorded)",
    "",
    "## Impact",
    pm.impact || "(not recorded)",
    "",
    "## Action taken",
    pm.action_taken || "(not recorded)",
    "",
    "## Evidence citations",
    ...(pm.evidence_citations || []).map((e) => `- ${e.claim} ([seq ${e.seq_ref}])`),
    "",
    "## Follow-ups",
    ...(pm.follow_ups && pm.follow_ups.length ? pm.follow_ups.map((f) => `- ${f}`) : ["- none identified"]),
    "",
    `_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/${incidentId}.jsonl._`,
  ];
  return lines.join("\n") + "\n";
}

async function generatePostmortem(incidentId) {
  const head = store.getHead(incidentId);
  const trace = store.getTrace(incidentId);
  if (!head || trace.length === 0) return null;

  const detectedEvent = trace.find((e) => e.type === "detected");
  const detectedTs = detectedEvent ? new Date(detectedEvent.ts).getTime() : null;
  const resolvedEvent = [...trace].reverse().find((e) => e.type === "status_change" && e.to === "resolved");
  const resolvedTs = resolvedEvent ? new Date(resolvedEvent.ts).getTime() : Date.now();
  const detectionToResolutionSeconds = detectedTs != null ? Math.round((resolvedTs - detectedTs) / 1000) : null;

  const traceSummary = summarizeTraceForPrompt(trace);
  const system =
    "You write incident postmortems. Every sentence in every field must be traceable to a " +
    "specific [seq N] line from the trace provided — never invent detail not present in it. If " +
    "the evidence is thin, say so plainly rather than padding with generic SRE language.";
  const userMsg =
    `Incident ${incidentId} on service ${head.service} has just resolved.\n\n` +
    `Full trace (chronological):\n${traceSummary}\n\n` +
    `Computed detection-to-resolution time: ${detectionToResolutionSeconds ?? "unknown"} seconds.\n\n` +
    "Call submit_postmortem with a complete, cited postmortem.";

  const { tool_calls } = await llm.chatWithTools({
    system,
    messages: [{ role: "user", content: userMsg }],
    tools: [POSTMORTEM_TOOL],
    toolChoice: { name: "submit_postmortem" },
  });

  const call = tool_calls && tool_calls[0];
  if (!call) {
    store.appendEvent(incidentId, {
      type: "assistant_text",
      turn: -1,
      text: "Postmortem generation failed: model returned no tool call.",
    });
    return null;
  }

  const pm = call.arguments;
  if (detectionToResolutionSeconds != null && pm.detection_to_resolution_seconds == null) {
    pm.detection_to_resolution_seconds = detectionToResolutionSeconds;
  }

  const relPath = path.join("remediations", "postmortems", `${incidentId}.md`);
  const absPath = path.join(REPO_ROOT, relPath);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, renderPostmortemMarkdown(incidentId, head, pm));

  store.appendEvent(incidentId, { type: "postmortem_generated", path: relPath, postmortem: pm });
  return pm;
}

module.exports = { generatePostmortem };
