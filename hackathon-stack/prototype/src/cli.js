#!/usr/bin/env node
// Entrypoint: starts the detection loop, the RCA agent, and the dashboard server, then renders
// an evolving terminal thread as things happen — nobody has to open this for the agent to notice
// and act, it's here so a human CAN watch and drill in with `detail`/`trace`/`ask`.

const fs = require("fs");
const path = require("path");
const readline = require("readline");

// Load .env by hand (zero-dependency prototype, no npm install) — must happen before requiring
// any module that reads process.env.* at top level (llm-client, flagd-client, lgtm-client).
function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const rawLine of fs.readFileSync(filePath, "utf8").split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}
loadDotEnv(path.join(__dirname, "..", "..", ".env"));

const store = require("./store");
const detector = require("./detector");
const rcaAgent = require("./rca-agent");
const postmortem = require("./postmortem");
const qa = require("./qa");
const learning = require("./learning");
const server = require("./server");

const lastPrintedSeq = new Map(); // incident id -> highest seq already rendered to the thread

function ts() {
  return new Date().toLocaleTimeString("en-US", { hour12: false });
}

function shortId(id) {
  return "INCIDENT-" + id.replace(/^inc-/, "").slice(0, 8);
}

function findProposalForEvent(head, proposalId) {
  return (head.proposals || []).find((p) => p.id === proposalId);
}

// Maps a raw trace event to a printable thread line, or null to suppress it — the terminal
// thread is deliberately not a raw event dump (that's what `trace <id>` is for).
function formatEvent(head, event) {
  switch (event.type) {
    case "detected":
      return {
        label: "NEW",
        text: `${event.signal.service} ${event.signal.signal_type} = ${Number(event.signal.current_value).toFixed(4)} (baseline ${Number(event.signal.baseline_mean).toFixed(4)}, z=${event.signal.z_score != null ? Number(event.signal.z_score).toFixed(2) : "n/a"})`,
      };
    case "hypothesis": {
      const prefix = event.contradicts_previous_hypothesis ? "[REVISED] " : "";
      return { label: "RCA", text: `${prefix}${event.confidence} confidence: ${event.root_cause}` };
    }
    case "action_executed": {
      const proposal = findProposalForEvent(head, event.proposal_id);
      const result = event.patch && event.patch.executed_result;
      const ok = event.patch && event.patch.status === "executed";
      if (proposal && proposal.action_type === "flagd_toggle") {
        const t = proposal.current_payload.target || {};
        return { label: "ACTION", text: `toggling ${t.flag} -> ${t.desired_state} (risk: ${proposal.risk_level}) — ${ok ? "executed" : "FAILED: " + (result && result.error)}` };
      }
      if (proposal && proposal.action_type === "code_fix_pr") {
        return { label: "ACTION", text: ok ? `opened PR ${result.pr_url}` : `PR failed: ${result && result.error}` };
      }
      return { label: "ACTION", text: ok ? "action executed" : "action failed" };
    }
    case "status_change":
      if (event.to === "resolved") {
        return { label: "RESOLVED", text: "signal back within baseline (consecutive clean checks passed)" };
      }
      if (event.to === "investigating_stalled") {
        return { label: "STALLED", text: "RCA loop hit its turn limit without a confident hypothesis" };
      }
      if (event.to === "awaiting_approval") {
        return { label: "WAITING", text: "proposal needs human approval — open the dashboard or `detail <id>`" };
      }
      return null;
    case "postmortem_generated":
      return { label: "POSTMORTEM", text: `written unprompted to ${event.path}` };
    default:
      return null; // tool_call / assistant_text / proposal_created etc. — see `trace <id>` for these
  }
}

function printThreadLines() {
  for (const row of store.listIncidents()) {
    const trace = store.getTrace(row.id);
    const head = store.getHead(row.id);
    const last = lastPrintedSeq.get(row.id) || 0;
    for (const event of trace) {
      if (event.seq <= last) continue;
      const formatted = formatEvent(head, event);
      if (formatted) {
        console.log(`[${ts()}] ${shortId(row.id)}  ${formatted.label.padEnd(9)} ${formatted.text}`);
      }
    }
    if (trace.length) lastPrintedSeq.set(row.id, trace[trace.length - 1].seq);
  }
}

function printHelp() {
  console.log(
    [
      "Commands:",
      "  list                        list all incidents with current status",
      "  detail <id>                 print the folded head (hypothesis, proposals, status)",
      "  trace <id>                  print the full raw event trace (tool calls, everything)",
      '  ask <id> "<question>"       ask a trace-grounded follow-up about an incident',
      '  correct <id> "<text>"       record a durable correction for this incident\'s (service, signal) pair',
      "  help                        show this message",
      "  exit                        quit",
    ].join("\n")
  );
}

function printList() {
  const rows = store.listIncidents();
  if (rows.length === 0) {
    console.log("(no incidents yet)");
    return;
  }
  for (const r of rows) {
    console.log(`${shortId(r.id).padEnd(20)} ${r.status.padEnd(18)} ${r.service || ""}  ${r.headline || ""}`);
  }
}

function resolveId(shortOrFull) {
  const rows = store.listIncidents();
  const match = rows.find((r) => r.id === shortOrFull || shortId(r.id) === shortOrFull || r.id.includes(shortOrFull));
  return match ? match.id : shortOrFull;
}

async function handleCommand(line) {
  const trimmed = line.trim();
  if (!trimmed) return;

  const askMatch = trimmed.match(/^ask\s+(\S+)\s+"(.+)"$/i) || trimmed.match(/^ask\s+(\S+)\s+(.+)$/i);
  if (askMatch) {
    const id = resolveId(askMatch[1]);
    try {
      const answer = await qa.ask(id, askMatch[2]);
      console.log(`\n${answer}\n`);
    } catch (err) {
      console.log(`Error: ${err.message}`);
    }
    return;
  }

  // Deliberately separate from `ask` above: a correction is a human explicitly choosing to
  // persist a note as durable policy, never inferred from an ordinary question.
  const correctMatch =
    trimmed.match(/^correct\s+(\S+)\s+"(.+)"$/i) || trimmed.match(/^correct\s+(\S+)\s+(.+)$/i);
  if (correctMatch) {
    const id = resolveId(correctMatch[1]);
    try {
      const priors = learning.recordCorrection(id, correctMatch[2]);
      console.log(
        `\nRecorded. This (service, signal) pair now has ${priors.corrections.length} correction(s) on file.\n`
      );
    } catch (err) {
      console.log(`Error: ${err.message}`);
    }
    return;
  }

  const [cmd, arg] = trimmed.split(/\s+/, 2);
  switch (cmd) {
    case "list":
      printList();
      break;
    case "detail": {
      const head = store.getHead(resolveId(arg));
      console.log(head ? JSON.stringify(head, null, 2) : "no such incident");
      break;
    }
    case "trace": {
      const trace = store.getTrace(resolveId(arg));
      console.log(trace.length ? trace.map((e) => JSON.stringify(e)).join("\n") : "no such incident (or empty trace)");
      break;
    }
    case "help":
      printHelp();
      break;
    case "exit":
    case "quit":
      process.exit(0);
      break;
    default:
      console.log(`Unknown command "${cmd}". Type "help" for the list.`);
  }
}

function startRepl() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: "> " });
  rl.prompt();
  rl.on("line", async (line) => {
    await handleCommand(line);
    rl.prompt();
  });
  rl.on("close", () => process.exit(0));
}

function main() {
  console.log("SREonCall — AI-native incident response prototype");
  console.log("Watching the target system for anomalies. Nothing to click — it notices on its own.");
  if (!process.env.OPENAI_API_KEY) {
    console.log(
      "\n⚠️  OPENAI_API_KEY is blank in .env — detection will still run, but RCA/postmortem/Q&A " +
        "calls will fail until it's set. Paste your team's key into .env and restart.\n"
    );
  }

  const dashboard = server.start();
  console.log(`Dashboard: http://localhost:${server.PORT}`);
  printHelp();
  console.log("");

  detector.start(rcaAgent, postmortem, printThreadLines);
  startRepl();

  process.on("SIGINT", () => {
    dashboard.close();
    process.exit(0);
  });
}

main();
