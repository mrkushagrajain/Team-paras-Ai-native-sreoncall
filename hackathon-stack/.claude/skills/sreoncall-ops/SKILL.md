---
name: sreoncall-ops
description: Connect to the sreoncall prototype's live incident feed as an MCP client — list incidents this agent opened on its own, read the evidence behind a hypothesis, and approve or reject a pending proposal. Use whenever you need to triage or act on this prototype's incidents from outside its own dashboard.
---

# sreoncall-ops

This skill is the operator's guide to `prototype/src/mcp-server.js` — a real MCP server, not a
platform-provided one, that exposes the sreoncall prototype's incident state as tools any MCP
client can call (this Claude session, Claude Desktop, another agent). It's the thing that makes
the propose→approve→act pattern *portable* instead of locked inside one dashboard's browser tab.

## Connecting

```bash
# one-time, from the prototype/ directory
claude mcp add sreoncall -- node src/mcp-server.js
```

Or run it directly to smoke-test the wire protocol by hand:

```bash
npm run mcp   # prototype/, starts the server on stdio; Ctrl-D to stop
```

It speaks newline-delimited JSON-RPC 2.0 on stdin/stdout — the actual MCP stdio transport, no
SDK dependency. `initialize` → `tools/list` → `tools/call` is the whole handshake.

## The contract this server enforces

Every tool here either **reads** incident state or **decides on an already-drafted proposal**.
None of them can originate a new action from scratch or mutate config directly — that mirrors
`agent-orchestrator.service.ts`'s gate and `mcp/tools.ts`'s `propose_*` tools in
`reference/sreoncall/`: the agent (running independently, on its own detection loop) drafts,
a human or an approving client decides. This server is an **approval console**, not a backdoor —
there is deliberately no `create_proposal` or `execute_proposal` tool. If you want the agent to
notice something and propose a fix, that already happens on its own; this skill is for reviewing
and deciding on what it already proposed.

## Tools

| Tool | Args | Use it to |
|---|---|---|
| `list_incidents` | `status?`, `service?` | See what the agent has opened, filtered by state |
| `get_incident` | `id` | Read one incident's full head — hypothesis, cited evidence, proposals, recovery checks |
| `list_pending_proposals` | — | See every proposal across all incidents still awaiting a decision, in one call |
| `ask_incident` | `id`, `question` | Ask a follow-up, answered only from that incident's actual stored trace |
| `approve_proposal` | `incident_id`, `proposal_id`, `approved_by?` | Approve — executes `current_payload` exactly as last drafted/edited |
| `reject_proposal` | `incident_id`, `proposal_id`, `note?` | Reject with an optional reason |

Every claim `get_incident`/`ask_incident` returns traces to a real stored event in that
incident's trace — there's no free-text summarization layer here that isn't grounded in
`data/incidents/<id>.jsonl`.

## A short triage workflow

1. `list_pending_proposals` — see what's waiting, across every open incident, in one call.
2. For each one that looks non-obvious, `get_incident` on its `incident_id` — read the cited
   evidence and risk level behind the proposal before deciding anything.
3. Still unsure? `ask_incident` with a specific question — it only answers from what's actually
   in that incident's trace, so a vague or unanswerable question surfaces as "the trace doesn't
   show that" rather than a fabricated answer.
4. `approve_proposal` or `reject_proposal` with a `note` explaining why — the note is persisted
   into the incident's history either way.

Risk levels (`proposal.risk_level`, surfaced by `get_incident`) are the agent's own signal for
how much scrutiny a proposal deserves before you approve it — treat `high` proposals as worth
reading the full cited evidence for, not just the one-line summary.
