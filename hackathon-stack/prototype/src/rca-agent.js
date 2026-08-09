// The RCA/reasoning loop: gives the LLM tool-use access to the observability stack, forces
// every claim to cite a real tool call, and lets a hypothesis be explicitly revised when new
// evidence contradicts it. This is where Auditability and Malleability actually happen — not
// as a coat of paint on the output, but as the shape of the loop itself.

const cfg = require("../config/detection.json");
const lgtm = require("./lgtm-client");
const flagd = require("./flagd-client");
const discovery = require("./discovery");
const store = require("./store");
const llm = require("./llm-client");
const actions = require("./actions");
const learning = require("./learning");

const SYSTEM_PROMPT = `You are an SRE investigating a live anomaly in a production-like system.
You do NOT know the cause in advance. Gather evidence with the tools before concluding.

Rules:
- Every factual claim you make must cite the exact tool call and value that backs it. Never
  assert something you haven't queried for.
- If new evidence contradicts a hypothesis you already submitted, say so explicitly and set
  contradicts_previous_hypothesis=true with a revision_note — do not silently drop the
  contradiction or restate the old conclusion as if nothing changed.
- You have no tool that can mute alerts, disable collectors, change detection thresholds, or
  otherwise touch how this system observes itself. Do not attempt to reason your way around
  that restriction — it does not exist to be worked around.
- list_flags is READ-ONLY corroborating evidence about the target system's fault-injection
  state. It is not proof by itself — a flag being on is one signal among several, not a
  substitute for looking at the actual error/latency/log/trace evidence.
- Investigate efficiently. Once you have enough independent evidence to support a confident
  root cause, call submit_hypothesis. Don't call tools you don't need.
- When recommending actions, prefer the smallest reversible fix first (e.g. toggling off a
  fault flag) over a code-level fix, unless the evidence shows the issue isn't flag-related.
- Any block marked "ADVISORY CONTEXT ONLY" describes outcomes of PAST incidents on this same
  service+signal. It is a prior, not proof — it exists to calibrate judgment (e.g. don't
  re-recommend an action a human has already rejected twice without a different rationale this
  time), never to substitute for gathering fresh evidence on THIS incident.
- If your conclusion for this incident matches a past one, say explicitly why the current
  evidence independently supports it — don't cite the past outcome as the reason.`;

const TOOL_DEFS = [
  {
    name: "query_metric",
    description: "Run an instant PromQL query against the metrics store (Mimir).",
    parameters: {
      type: "object",
      properties: { promql: { type: "string", description: "PromQL query string" } },
      required: ["promql"],
    },
  },
  {
    name: "query_metric_range",
    description: "Run a PromQL range query for the last N minutes, useful for seeing a trend.",
    parameters: {
      type: "object",
      properties: {
        promql: { type: "string" },
        sinceMinutes: { type: "number", description: "How many minutes of history, default 15" },
        stepSeconds: { type: "number", description: "Step size in seconds, default 15" },
      },
      required: ["promql"],
    },
  },
  {
    name: "query_logs",
    description: "Run a LogQL selector against the logs store (Loki) for the last N minutes.",
    parameters: {
      type: "object",
      properties: {
        logqlSelector: { type: "string", description: 'e.g. {service_name="payment"} |= "error"' },
        sinceMinutes: { type: "number", description: "default 10" },
      },
      required: ["logqlSelector"],
    },
  },
  {
    name: "search_traces",
    description: "Search recent traces in Tempo by tag filter, e.g. service.name=payment error=true.",
    parameters: {
      type: "object",
      properties: {
        tagFilter: { type: "string" },
        limit: { type: "number", description: "default 5" },
      },
      required: ["tagFilter"],
    },
  },
  {
    name: "list_metric_names",
    description: "List all metric names currently exported (from the discovery cache) — use this to find the real metric name instead of guessing.",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "list_flags",
    description: "READ-ONLY: list the target system's fault-injection flags and their current on/off state. Corroborating evidence only, never proof by itself.",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "get_incident_history",
    description: "Look up past incidents, optionally filtered by service, to check if this looks like a recurrence.",
    parameters: {
      type: "object",
      properties: {
        serviceName: { type: "string" },
        limit: { type: "number", description: "default 5" },
      },
    },
  },
  {
    name: "submit_hypothesis",
    description: "Conclude the investigation with a cited root-cause hypothesis and recommended actions. Terminal — ends the investigation turn.",
    parameters: {
      type: "object",
      properties: {
        headline: { type: "string", description: "2-3 sentence summary a human reads first" },
        root_cause: { type: "string" },
        confidence: { type: "string", enum: ["low", "medium", "high"] },
        affected_service: { type: "string" },
        evidence: {
          type: "array",
          items: {
            type: "object",
            properties: {
              claim: { type: "string" },
              source: { type: "string", enum: ["metric", "log", "trace", "flag", "history"] },
              query_or_selector: { type: "string" },
              observed_value: { type: "string" },
              timestamp: { type: "string" },
            },
            required: ["claim", "source", "query_or_selector", "observed_value"],
          },
        },
        recommended_actions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              description: { type: "string" },
              type: { type: "string", enum: ["flagd_toggle", "code_fix_pr"] },
              risk_level: { type: "string", enum: ["low", "medium", "high", "critical"] },
              target: {
                type: "object",
                description:
                  "REQUIRED and must be non-empty for type=flagd_toggle: {flag, desired_state} " +
                  "using the exact flag name from list_flags (e.g. {\"flag\": \"paymentUnreachable\", " +
                  "\"desired_state\": \"off\"}). A flagd_toggle action without both fields cannot be " +
                  "executed and will just be stuck waiting on a human. For code_fix_pr: {} (the PR " +
                  "content is assembled from this hypothesis automatically).",
                properties: {
                  flag: { type: "string" },
                  desired_state: { type: "string" },
                },
              },
            },
            required: ["description", "type", "risk_level"],
          },
        },
        contradicts_previous_hypothesis: { type: "boolean" },
        revision_note: { type: "string", description: "Required if contradicts_previous_hypothesis is true" },
      },
      required: ["headline", "root_cause", "confidence", "affected_service", "evidence", "recommended_actions"],
    },
  },
];

async function executeTool(name, args, incidentId, turn) {
  let output;
  try {
    switch (name) {
      case "query_metric":
        output = await lgtm.queryMetric(args.promql);
        break;
      case "query_metric_range":
        output = await lgtm.queryMetricRange(args.promql, args.sinceMinutes, args.stepSeconds);
        break;
      case "query_logs":
        output = await lgtm.queryLogs(args.logqlSelector, args.sinceMinutes);
        break;
      case "search_traces":
        output = await lgtm.searchTraces(args.tagFilter, args.limit);
        break;
      case "list_metric_names":
        output = { names: discovery.getCache().metricNames };
        break;
      case "list_flags":
        output = await flagd.listFlags();
        break;
      case "get_incident_history":
        output = store.listIncidents({ service: args.serviceName, limit: args.limit || 5 });
        break;
      default:
        output = { error: `unknown tool ${name}` };
    }
  } catch (err) {
    output = { error: String(err.message || err) };
  }

  const summary = JSON.stringify(output);
  store.appendEvent(incidentId, {
    type: "tool_call",
    turn,
    tool: name,
    input: args,
    output_summary: summary.length > 2000 ? summary.slice(0, 2000) + "…(truncated)" : summary,
  });

  return output;
}

function handleSubmitHypothesis(incidentId, turn, args) {
  store.appendEvent(incidentId, { type: "hypothesis", turn, ...args });
  actions.handleNewHypothesis(incidentId, args).catch((err) => {
    console.error(`[actions] handleNewHypothesis(${incidentId}) failed:`, err.message);
  });
}

async function runLoop(incidentId, messages) {
  for (let turn = 0; turn < cfg.rca_max_turns; turn++) {
    const { content, tool_calls, raw_message } = await llm.chatWithTools({
      system: SYSTEM_PROMPT,
      messages,
      tools: TOOL_DEFS,
    });

    if (content) store.appendEvent(incidentId, { type: "assistant_text", turn, text: content });

    if (!tool_calls || tool_calls.length === 0) {
      messages.push({ role: "assistant", content: content || "" });
      messages.push({
        role: "user",
        content: "Continue investigating with a tool call, or call submit_hypothesis when you have enough cited evidence.",
      });
      continue;
    }

    messages.push(raw_message);

    let submitted = null;
    for (const tc of tool_calls) {
      const result = await executeTool(tc.name, tc.arguments, incidentId, turn);
      const toolContent = JSON.stringify(result);
      messages.push({
        role: "tool",
        tool_call_id: tc.id,
        content: toolContent.length > 4000 ? toolContent.slice(0, 4000) + "…(truncated)" : toolContent,
      });
      if (tc.name === "submit_hypothesis") submitted = { turn, args: tc.arguments };
    }

    if (submitted) {
      handleSubmitHypothesis(incidentId, submitted.turn, submitted.args);
      return;
    }
  }

  const head = store.getHead(incidentId);
  store.appendEvent(incidentId, { type: "status_change", from: head.status, to: "investigating_stalled" });
}

// Advisory-only pattern history — never fed in on a first-ever occurrence (recurrence_count 0),
// and always headed explicitly so the model can't mistake it for evidence about THIS incident.
// See the two SYSTEM_PROMPT sentences above for the matching calibration-vs-proof framing.
function buildAdvisoryContextBlock(head) {
  const priors = learning.getPriors(head.service, head.signal_type, head.id);
  if (priors.recurrence_count === 0) return "";

  const o = priors.outcomes;
  const mostRecent = priors.prior_incidents[0];
  const recentLine = mostRecent
    ? `Most recent prior hypothesis (${mostRecent.id}): "${mostRecent.headline || "(no headline)"}" — ` +
      `root cause: "${mostRecent.root_cause || "(unrecorded)"}".`
    : "";

  // Human corrections are a distinct signal from outcome tallies above — a person explicitly
  // said "here's what was actually true/wrong" via cli.js's `correct` command (never inferred
  // from an ordinary Q&A). Still advisory-only: the same independent-justification rule applies
  // to a correction as to any other prior-incident fact.
  const correctionsBlock = priors.corrections.length
    ? `\nHuman corrections on this exact (service, signal) pair (still advisory — justify any ` +
      `matching conclusion from THIS incident's own fresh evidence, per the rule above): ` +
      priors.corrections.map((c) => `"${c.text}" [from ${c.source_incident_id}]`).join("; ")
    : "";

  return (
    `\n\nADVISORY CONTEXT ONLY (not evidence for this incident):\n` +
    `Pattern history for (service=${head.service}, signal=${head.signal_type}): ` +
    `${priors.recurrence_count} prior incident(s) with this exact signal. ` +
    `Past outcomes on proposed actions: ${o.approved_as_is} approved as-is, ` +
    `${o.approved_after_edit} approved after human edited them, ${o.rejected} rejected. ` +
    `${recentLine}` +
    correctionsBlock
  );
}

function initialUserMessage(head) {
  return (
    `New anomaly detected on entity "${head.service}".\n` +
    `Signal: ${head.signal_type}\n` +
    `PromQL used to detect it: ${head.detected.promql_used}\n` +
    `Current value: ${head.detected.current_value}, baseline mean: ${head.detected.baseline_mean}, ` +
    `baseline stddev: ${head.detected.baseline_stddev}, z-score: ${head.detected.z_score}\n` +
    `Detection reason: ${head.detected.reason}\n\n` +
    `Investigate the root cause using the tools available. Cite evidence for every claim.` +
    buildAdvisoryContextBlock(head)
  );
}

async function investigate(incidentId) {
  const head = store.getHead(incidentId);
  store.appendEvent(incidentId, { type: "status_change", from: head.status, to: "investigating" });
  const messages = [{ role: "user", content: initialUserMessage(head) }];
  await runLoop(incidentId, messages);
}

async function reinvestigate(incidentId, { note }) {
  const head = store.getHead(incidentId);
  const priorHypothesis = head.latest_hypothesis
    ? JSON.stringify(head.latest_hypothesis)
    : "(no hypothesis submitted yet)";
  const message =
    `New evidence arrived on an incident you're already tracking.\n` +
    `Your previous hypothesis: ${priorHypothesis}\n\n` +
    `New evidence: ${note}\n\n` +
    `Confirm your previous hypothesis, or revise it (contradicts_previous_hypothesis=true with a ` +
    `revision_note) if this evidence doesn't fit. Use tools to check before deciding.` +
    buildAdvisoryContextBlock(head);
  const messages = [{ role: "user", content: message }];
  if (head.status !== "investigating") {
    store.appendEvent(incidentId, { type: "status_change", from: head.status, to: "investigating" });
  }
  await runLoop(incidentId, messages);
}

module.exports = { investigate, reinvestigate, TOOL_DEFS, SYSTEM_PROMPT };
