#!/usr/bin/env node
// Minimal, dependency-free MCP server exposing this incident system's propose->approve->act
// console as real tools any MCP client (Claude Code, Claude Desktop, another agent session) can
// call. Speaks the actual MCP stdio transport directly — newline-delimited JSON-RPC 2.0 on
// stdin/stdout — rather than pulling in @modelcontextprotocol/sdk, consistent with this repo's
// zero-dependency package.json. stdout is the wire protocol: only JSON-RPC frames go there,
// every diagnostic goes to stderr via console.error.
//
// This is what makes the propose->approve shape (actions.js, mirroring mcp/tools.ts's propose_*
// contract) an actual droppable capability instead of internal-only glue: register this with
// `claude mcp add sreoncall -- node src/mcp-server.js` (see .claude/skills/sreoncall-ops/SKILL.md)
// and any MCP client gets read access to every open incident plus the ability to approve/reject
// a pending proposal — never a raw createProposal/executeProposal/config-mutation tool. This is
// a portable *approval console*, not a way to bypass Ownership's draft-then-approve gate.

const readline = require("readline");
const store = require("./store");
const actions = require("./actions");
const qa = require("./qa");

const PROTOCOL_VERSION = "2024-11-05";

const TOOLS = [
  {
    name: "list_incidents",
    description: "List incidents this agent has opened on its own, optionally filtered by status or service.",
    inputSchema: {
      type: "object",
      properties: {
        status: { type: "string", description: "open | investigating | awaiting_approval | monitoring | resolved | closed" },
        service: { type: "string" },
      },
    },
  },
  {
    name: "get_incident",
    description: "Get one incident's full head: detected signal, latest hypothesis, cited evidence, proposals, recovery checks.",
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
  },
  {
    name: "list_pending_proposals",
    description: "List every proposal across all incidents still awaiting a human decision (status pending or edited).",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "ask_incident",
    description: "Ask a follow-up question about an incident, answered only from its actual stored trace — never a fresh investigation.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string" }, question: { type: "string" } },
      required: ["id", "question"],
    },
  },
  {
    name: "approve_proposal",
    description: "Approve a pending/edited proposal. Executes its current_payload exactly as drafted or last human-edited — never the original draft if it was edited.",
    inputSchema: {
      type: "object",
      properties: { incident_id: { type: "string" }, proposal_id: { type: "string" }, approved_by: { type: "string" } },
      required: ["incident_id", "proposal_id"],
    },
  },
  {
    name: "reject_proposal",
    description: "Reject a pending/edited proposal with an optional reason.",
    inputSchema: {
      type: "object",
      properties: { incident_id: { type: "string" }, proposal_id: { type: "string" }, note: { type: "string" } },
      required: ["incident_id", "proposal_id"],
    },
  },
];

function listPendingProposals() {
  const pending = [];
  for (const row of store.listIncidents()) {
    const head = store.getHead(row.id);
    if (!head) continue;
    for (const p of head.proposals || []) {
      if (p.status === "pending" || p.status === "edited") pending.push({ incident_id: row.id, ...p });
    }
  }
  return pending;
}

async function callTool(name, args = {}) {
  switch (name) {
    case "list_incidents":
      return store.listIncidents({ status: args.status, service: args.service });
    case "get_incident": {
      const head = store.getHead(args.id);
      if (!head) throw new Error(`no such incident ${args.id}`);
      return head;
    }
    case "list_pending_proposals":
      return listPendingProposals();
    case "ask_incident":
      return { answer: await qa.ask(args.id, args.question) };
    case "approve_proposal":
      return actions.approveProposal(args.incident_id, args.proposal_id, args.approved_by || "mcp-client");
    case "reject_proposal":
      actions.rejectProposal(args.incident_id, args.proposal_id, args.note, "mcp-client");
      return { ok: true };
    default:
      throw new Error(`unknown tool: ${name}`);
  }
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

function reply(id, result) {
  send({ jsonrpc: "2.0", id, result });
}

function replyError(id, code, message) {
  send({ jsonrpc: "2.0", id, error: { code, message } });
}

async function handleMessage(msg) {
  const { id, method, params } = msg;
  const isNotification = id === undefined;

  try {
    if (method === "initialize") {
      return reply(id, {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: { name: "sreoncall-ops", version: "0.1.0" },
      });
    }
    if (method === "notifications/initialized") return; // notification, no response expected
    if (method === "tools/list") return reply(id, { tools: TOOLS });
    if (method === "tools/call") {
      const { name, arguments: toolArgs } = params || {};
      try {
        const result = await callTool(name, toolArgs);
        return reply(id, { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] });
      } catch (err) {
        // Tool-level failure is a valid JSON-RPC *result* with isError:true, not a JSON-RPC
        // error — per the MCP spec, so the calling client can surface the failure normally
        // instead of treating it as a protocol break. Mirrors server.js's handleApi try/catch.
        return reply(id, { content: [{ type: "text", text: String(err.message || err) }], isError: true });
      }
    }
    if (isNotification) return; // unrecognized notification: ignore rather than error
    return replyError(id, -32601, `method not found: ${method}`);
  } catch (err) {
    if (!isNotification) replyError(id, -32603, String(err.message || err));
  }
}

function start() {
  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let msg;
    try {
      msg = JSON.parse(trimmed);
    } catch (err) {
      console.error("[mcp-server] bad JSON-RPC line on stdin:", err.message);
      return;
    }
    handleMessage(msg).catch((err) => console.error("[mcp-server] handler error:", err));
  });
  rl.on("close", () => process.exit(0));
  console.error("[mcp-server] sreoncall-ops MCP server ready on stdio");
}

if (require.main === module) start();

module.exports = { TOOLS, callTool };
