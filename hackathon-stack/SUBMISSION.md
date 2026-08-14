# SREonCall Prototype — Submission

## Team + members
- Team: team-4
- Members: Paras Bhardwaj, Trilok Rajput, Kushagra Jain

## One-line pitch
An AI-native on-call agent that notices anomalies in the target stack on its own,
investigates with cited metric/log/trace evidence, drafts a proposed fix, and — once
approved — opens a real GitHub PR, all without a human ever clicking "start investigation."

## Interface(s) we built

| Interface | What it's for | Ladder rungs it hits |
|---|---|---|
| **CLI** (`npm start`) | Live terminal thread of the detection→RCA→proposal loop as it happens | Agency (runs unattended), Auditability (raw event stream) |
| **Web dashboard** (`npm run dashboard`) | Command Center (open incidents + correlation groups), Topology (live trace-derived service graph), Thread view, Proposal cards | Progressive disclosure, Auditability, Ownership (inline approve/edit/reject) |
| **MCP server** (`npm run mcp`) | Portable approval console over stdio — lets Claude Desktop/another agent list incidents, read evidence, and approve/reject proposals | Agency + Ownership, without a browser — deliberately can't originate or bypass an action (no `create_proposal`/`execute_proposal` tool) |

## Architecture in 3-5 bullets
- **Discovery → Detection**: `discovery.js` auto-discovers live services from Mimir (no
  hardcoded list); `detector.js` runs a self-built EWMA/z-score baseline per entity every 15s
  across 5 signals (error rate, latency, CPU, memory, traffic volume) — deliberately
  deterministic, so the agent's own reasoning can never talk its way past the detection floor.
- **RCA**: on breach, `rca-agent.js` fires an LLM tool-use loop (unawaited — no human trigger)
  with tools `query_metric` / `query_logs` / `search_traces` / `list_flags` /
  `get_incident_history` / `propose_signal_type`, gated so `submit_hypothesis` is rejected
  unless it cites ≥2 distinct evidence types (metric/log/trace/flag).
- **Proposal → Approval → Action**: `actions.js` turns each hypothesis's recommended action
  into a `Proposal`, checks it against `config/autonomy.json` (risk level vs. approval
  threshold), and either auto-executes low-risk actions (flag toggle, opening a PR) or waits
  for approval via the dashboard or MCP.
- **Postmortem + Learning**: on recovery, `postmortem.js` auto-generates a postmortem
  (forced LLM tool call, cites the incident's own evidence trail); `learning.js` tracks
  recurrence and proposes a new alert rule after the 3rd occurrence of the same pattern.
- **Correlation**: `correlate.js` re-synthesizes the open incident set via LLM whenever it
  changes, grouping incidents that share a root cause instead of listing them as unrelated.

## Key prompts / tool defs
- RCA tool set (`rca-agent.js`): `query_metric`, `query_logs`, `search_traces`, `list_flags`,
  `get_incident_history`, `propose_signal_type`, `submit_hypothesis` — the last one is a
  forced-schema call with an evidence-diversity gate (≥2 of {metric, log, trace, flag}) before
  it's accepted; also carries `contradicts_previous_hypothesis` / `revision_note` fields so a
  later hypothesis can explicitly supersede an earlier one instead of silently overwriting it.
- Postmortem/correlation are both forced single-tool calls (`submit_postmortem`,
  `submit_correlation`) rather than free-text generation, so their output shape is guaranteed
  even though the content is LLM-authored.

## What's NOT production-ready yet
- **The "learning" loop only half-closes.** `learning.js` can propose a new alert rule or
  signal type and open a real PR for it, but merging that PR does nothing — `detector.js`
  never reads the directory it writes to. Actually activating a learned signal still requires
  a human to run `scripts/activate-alert-rule.js` by hand.
- **Silent LLM-failure handling in correlation.** If `correlate.js`'s LLM call fails, it
  persists an `error` field into `data/correlation.json`, but the Command Center UI has no
  branch for that state — it reads as "correlation hasn't run yet" instead of "it broke."
- **MCP approval surface is thinner than the dashboard's.** `mcp-server.js` exposes
  `approve_proposal`/`reject_proposal` but no `edit_proposal` — editing a draft before
  approving it only works from the web UI.
- **Not every PR traces back to a submitted hypothesis.** `propose_signal_type` can
  auto-execute (open a PR) mid-investigation, before `submit_hypothesis` is ever called —
  intentional, but worth knowing before a judge asks "does every PR trace to a hypothesis?"
- **One confirmed detection gap still open**: `productCatalogFailure` only fails one specific
  product ID, so it's only caught if the load generator happens to request that ID during the
  observation window (see `KNOWN-LIMITATIONS.md`).

## One thing the real SREonCall product should borrow from our build
The evidence-diversity gate on hypothesis submission (`rca-agent.js`, ≥2 independent evidence
types required before a root cause is accepted) — it's a small, cheap check that directly
prevents the single most common failure mode of LLM-driven RCA: a plausible-sounding story
backed by one convenient metric. The production `agent-orchestrator.service.ts` reasons over
tools already but doesn't appear to enforce anything like this before treating a hypothesis as
actionable.
