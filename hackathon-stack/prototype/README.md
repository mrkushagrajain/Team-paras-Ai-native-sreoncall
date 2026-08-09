# sreoncall prototype

An AI-native incident-response agent: it polls the shared LGTM stack on its own, detects
anomalies against a self-built EWMA baseline, investigates via tool-use RCA, drafts a
proposal, and executes only after a human (or an approving MCP client) says yes. No SaaS-style
"click to start an investigation" flow anywhere — see `../CLAUDE.md` for the full rationale.

## Running it

```bash
npm start            # src/cli.js — terminal thread renderer, runs the detection loop
npm run dashboard     # src/server.js — serves the built React dashboard + JSON API on :PORT
npm run build:frontend  # rebuild frontend/dist/ after touching frontend/src/**
```

`src/server.js` reads `frontend/dist/` fresh on every request — no restart needed after a
frontend rebuild, just re-run `npm run build:frontend`.

## MCP server — a portable approval console

```bash
npm run mcp   # src/mcp-server.js — zero-dependency MCP server on stdio (JSON-RPC 2.0)
```

This exposes the exact same incident state and propose→approve→act gate the dashboard uses, but
over the real MCP stdio transport instead of the dashboard's own HTTP API — so any MCP client
(this Claude session, Claude Desktop, another agent) can list open incidents, read the cited
evidence behind a hypothesis, and approve or reject a pending proposal, without going through a
browser. It deliberately has no `create_proposal`/`execute_proposal` tool — it can only decide on
what the agent already proposed, never originate or bypass an action.

Register it with a client:

```bash
claude mcp add sreoncall -- node src/mcp-server.js
```

Full tool reference and a triage workflow: `../.claude/skills/sreoncall-ops/SKILL.md`.

## Known gaps

See `KNOWN-LIMITATIONS.md` for confirmed detection coverage gaps (not bugs — signal-set
limitations, with evidence and what closing them would take).
