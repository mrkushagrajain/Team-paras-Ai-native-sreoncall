# SREonCall Agent — Hackathon Submission (team-4)

## Team + members

**team-4** — Paras, Kushagra Jain, Trilok

## One-line pitch

An AI-native SRE agent that continuously watches 5 live signals across the OTel Demo service graph,
detects anomalies unprompted via adaptive EWMA baselines, runs a multi-turn tool-use RCA loop that
cites every claim to an exact metric/log/trace, proposes gated actions (flag toggles or real GitHub
PRs), self-corrects its hypothesis when new evidence contradicts it, and writes a fully-cited
postmortem the instant an incident resolves — all without a human ever clicking "start".

## Interface(s) we built

**React + TypeScript web dashboard** (`prototype/frontend/`) served by a plain Node HTTP server
(`prototype/src/server.js`). No framework beyond Vite — the reasoning depth came first.

| Trait | What's actually there |
|---|---|
| **Observability** | Live Mimir/Loki/Tempo queries on every RCA turn — metric trends, log bursts, trace spans — all pulled at investigation time, never cached or canned. A 15s detector loop continuously tracks 5 signals (error rate, p95 latency, CPU, memory, traffic drop) per service via adaptive EWMA z-scores. |
| **Agency** | Detection fires every 15 seconds unprompted. RCA launches the moment an incident opens. Postmortem generates the instant an incident resolves. Learning tracks outcomes across incidents and proposes standing alert rules when a pattern repeats — no human initiates any of these. |
| **Auditability** | Every hypothesis claim cites the exact tool call that produced it (`query_metric`, `query_logs`, `search_traces`). The UI renders an evidence table (claim → source → query used → observed value) on every hypothesis bubble. Postmortems cite `[seq N]` from the event log for every sentence. |
| **Malleability** | Proposals support approve / **edit-then-approve** / reject. Humans can modify the action payload before execution; the executed value is always `current_payload`, never the original. When new evidence contradicts a prior hypothesis, the agent explicitly sets `contradicts_previous_hypothesis: true` and states the revision — not silently overwritten. |
| **Progressive disclosure** | Every incident bubble leads with a 2–3 line headline + confidence score. Evidence table, raw query results, and full JSON are collapsed and available on demand. Chat and per-incident Q&A let users drill in further without cluttering the main view. |
| **Ownership** | Every hypothesis ends with concrete `recommended_actions` scoped to the specific incident. Low-risk fixes (flag toggles) auto-execute under `auto_low` autonomy. Code-level fixes open a real PR on the team's repo (`https://github.com/mrkushagrajain/Team-paras-Ai-native-sreoncall.git`) via `gh pr create` — not a written suggestion. |

## Architecture

**Backend** (`prototype/src/`)

- **`detector.js`** — 15s polling loop. Pulls 5 signals per service from Mimir via PromQL. Maintains
  per-signal EWMA baselines (α=0.2). Opens an incident when z-score > 3 (warmup: first 4 ticks).
  Structurally isolated — never imports `rca-agent.js` or `actions.js`, and `config/detection.json`
  is never imported by those modules either. Thresholds cannot be loosened by incident resolution code.

- **`rca-agent.js`** — Multi-turn LLM tool-use loop. Tools: `query_metric`, `query_metric_range`,
  `query_logs`, `search_traces`, `list_metric_names`, `list_flags` (read-only corroboration only),
  `get_incident_history`, `submit_hypothesis`. System prompt enforces: every claim cites a tool
  result; `list_flags` is corroboration not proof; contradictions must be explicitly declared;
  observability infrastructure is off-limits.

- **`actions.js`** — Proposal lifecycle (create → edit → approve → execute). Autonomy rules from
  `config/autonomy.json` gate auto-execution: `auto_low` executes only `low`-risk proposals below
  `approval_threshold`. Two action types: `flagd_toggle` (reversible, low-risk) and `code_fix_pr`
  (durable, opens a real GitHub PR). Original payload is immutable; approval always executes
  `current_payload`.

- **`postmortem.js`** — Fires unprompted the instant `status → resolved`. Single LLM call with
  `submit_postmortem` tool. Every sentence must cite `[seq N]` from the incident event log.

- **`learning.js`** — Tracks recurrence (service × signal × root_cause). Stores human corrections
  (reject/edit outcomes) as advisory context for future similar incidents. Proposes frozen
  `activated-signals` alert rules when a pattern exceeds a repeat threshold.

- **`store.js`** — Append-only JSONL event log per incident (`data/incidents/inc-*.jsonl`) + a
  derived head snapshot (`inc-*.json`). Head is always exactly the result of replaying the full
  log via a pure `foldEvent()` reducer — never hand-edited. Single source of truth.

- **`llm-client.js`** — The only file that calls an LLM provider. Wraps OpenAI Chat Completions
  with tool-use support. Swappable by editing this file alone.

- **`lgtm-client.js`** — Read-only HTTP client for Mimir (`/prometheus/api/v1/query*`), Loki
  (`/loki/api/v1/query_range`), and Tempo (`/api/search`). No write capability whatsoever.

- **`flagd-client.js`** — Separate module (different trust model from lgtm-client.js). Provides
  `listFlags` (read-only) and `toggleFlag` (write, called only by `actions.js` after approval).
  Never importable by the detector or RCA loop.

- **`discovery.js`** — Caches real metric names, service names, and container names from Mimir
  (refreshed every 600s). RCA agent queries this before writing PromQL — no metric name guessing.

- **`chat-agent.js`** — Global freeform chat endpoint. LLM answers questions about current system
  state using incident summaries as context. Separate from the incident-scoped Q&A in `qa.js`.

**Frontend** (`prototype/frontend/src/`)

- **`App.tsx`** — Root. Polls `/api` every 4s. Tracks new incidents via Set. Routes between
  Overview, Dashboard, and per-incident ThreadView.
- **`ThreadView.tsx`** — Renders incident events as a chat-like thread. Bubble types: detected,
  hypothesis (with evidence table), proposal (with edit/approve/reject), status change, postmortem.
- **`GreetDashboard.tsx`** — System overview: open/awaiting/resolved counts, signal breakdown,
  executed-action totals, live service list.
- **`ProposalCard.tsx`** — Renders original + current payload, full edit history, approve/reject/edit
  controls. Humans edit `current_payload` before approval; `original_payload` is display-only.
- **`ChatBar.tsx`** — Fixed bottom chat bar. Browser speech recognition for input, speech synthesis
  for output. Maintains message history in memory, sends last 10 turns with each request.
- **`Sidebar.tsx`** — Navigation. Sections: active incidents, RCA-in-progress, resolved postmortems.
  New-incident pips, status-coloured dots, time-ago labels.

**State model**

```
Incident lifecycle:
  detected (open) → investigating → awaiting_approval
      → approved → monitoring → resolved → closed (postmortem generated)
      → rejected → open (agent learns from rejection)

Event log example:
  { seq: 1, type: "detected",           signal: { ... } }
  { seq: 2, type: "hypothesis",         headline: "...", evidence: [...], contradicts_previous: false }
  { seq: 3, type: "proposal_created",   proposal: { action_type, risk_level, original_payload, ... } }
  { seq: 4, type: "proposal_approved",  patch: { current_payload } }
  { seq: 5, type: "action_executed",    result: { ... } }
  { seq: 6, type: "status_change",      from: "monitoring", to: "resolved" }
  { seq: 7, type: "postmortem_generated", postmortem: { timeline, root_cause, evidence_citations } }
```

**Structural self-blinding guards**

- `lgtm-client.js` has zero write methods — the observability pipeline cannot be modified by any
  agent code path.
- `config/detection.json` is never imported by `rca-agent.js` or `actions.js` — incident response
  code structurally cannot loosen detection thresholds.
- `config/activated-signals.json` (human-activated alert rules) is only written by the human-facing
  `scripts/activate-alert-rule.js` CLI — never by incident response code.
- `list_flags` is a read-only corroboration tool in the RCA loop — the LLM's callable tool list
  contains no mute/disable/toggle function; `toggleFlag` lives only in `actions.js`, gated behind
  the proposal approval flow.

## What's NOT production-ready yet

- **No hosted deployment** — runs locally (`node prototype/src/server.js`) against the shared
  hackathon LGTM stack (Mimir at `10.10.1.139:9009`, Loki at `10.10.1.139:3100`, Tempo at
  `10.10.1.139:3200`).
- **`gh` CLI requires local auth** — `code_fix_pr` actions construct a real branch, commit, and
  push, but `gh pr create` needs `gh auth login` run locally to complete the PR open. Falls back
  to a compare URL otherwise.
- **No extended soak test** — detector, postmortem, and learning loops have each been confirmed
  firing unattended individually; they have not been stress-tested concurrently over hours.
- **No multi-tenant auth** — single implicit tenant, explicit scope cut for this prototype.
- **Frontend is pre-built** — `prototype/frontend/dist/` is checked in; a fresh `vite build` is
  needed if frontend source changes.

## One thing the real SREonCall product should borrow

**Hypothesis revision as a first-class event, not a silent overwrite.**

The real platform's investigation loop produces a single hypothesis per incident. When an agent
updates its view based on new evidence, that update overwrites the prior hypothesis with no record
of what changed or why. Our prototype appends every hypothesis turn to the incident's JSONL event
log with a `contradicts_previous_hypothesis` flag and a `revision_note` field. The UI shows the
full revision history in the thread. This matters in two ways: (1) a human reviewing the incident
can see *why* the agent changed its mind — not just what it currently thinks — which is the
difference between trusting an agent's conclusion and being forced to accept it; (2) the event log
becomes a genuine audit trail for postmortem and learning, not a snapshot of a single final opinion.
It's a small schema addition with an outsized effect on how much a human can actually verify and
trust the agent's reasoning under pressure.
