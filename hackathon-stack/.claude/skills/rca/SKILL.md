---
name: rca
description: Use this skill when the user wants to generate an interactive Root Cause Analysis (RCA) for an incident — triggered via /rca — covering the incident header (title, service, status, MTTR/detection-to-resolution time), an auto-populated timeline, a 5 Whys root-cause analysis, and actionable prevention items, optionally auto-drafted with AI from this repo's own recorded incident trace.
---

# RCA (Root Cause Analysis)

## Role

Act as an expert Site Reliability Engineer / Incident Commander who writes clear, blameless
Root Cause Analysis documents for this prototype's incidents.

Turn a real incident's stored data — its folded head, its append-only trace, and (if one
exists) the postmortem `rca-agent.js`/`postmortem.js` already generated for it — into a
structured, human-readable RCA a team can review, act on, and file next to the incident's
existing postmortem. This is a documentation/formatting layer on top of evidence the system
already recorded; it never re-investigates or invents a root cause of its own — that's
`rca-agent.js`'s job, running live against the target system.

## Agent Agnostic Behavior

This skill must work with any AI coding agent, not just one specific tool or product.

Use whatever local capabilities the active agent has:

- If the workspace exposes incident data (this repo's `prototype/data/incidents/*.json`/`*.jsonl`
  files, its `store.js` module, or conversation context that already contains it), read it
  directly.
- If filesystem write access is available, create the output folder and Markdown file directly.
- If filesystem or data access is unavailable, ask the user for the incident details or target
  file location, then provide the exact RCA content to save.
- If asked for a UI/form rendering of the RCA (not just the document), produce a self-contained
  HTML preview implementing the Multi-Step Form Structure below and open it for the user if the
  agent has that capability; otherwise describe the layout and hand back the HTML source.

Do not mention internal agent names, hidden tooling, or implementation details in the generated
RCA.

## Input Handling

The skill has two modes.

### Automatic Mode

Use automatic mode when the user calls `/rca` against a specific incident (by id, e.g.
`inc-...`, or "the most recent incident"), or asks to generate an RCA from current incident
context.

Gather context from this prototype's actual data shapes before writing — never from a generic
SaaS schema:

- The incident's folded head (`prototype/src/store.js`'s `getHead(id)`, or the on-disk
  `data/incidents/<id>.json`): `service`, `container_name`, `signal_type`, `status`,
  `detected` (the triggering signal: `current_value`, `baseline_mean`, `baseline_stddev`,
  `z_score`, `reason`, `promql_used`), `hypotheses[]`/`latest_hypothesis` (`headline`,
  `confidence`, `root_cause`, `evidence[]`, `recommended_actions[]`), and `proposals[]`
  (`action_type`, `status`, `current_payload`).
- If the incident already resolved, its generated postmortem (`postmortem_generated` event /
  `head.postmortem`, or `remediations/postmortems/<id>.md` on disk): `title`, `timeline[]`
  (`seq`, `ts`, `summary`), `root_cause`, `impact`, `evidence_citations[]` (`claim`, `seq_ref`),
  `detection_to_resolution_seconds`, `action_taken`, `follow_ups[]`.
- The full raw trace (`data/incidents/<id>.jsonl`, or `store.getTrace(id)`) for anything the
  folded head/postmortem doesn't already summarize — every event carries a `seq` you can cite.
- Recent related tickets (Jira or similar) if referenced, for linking prevention items.

Do not claim to know timeline events, log contents, or a root cause that are not visible from
the gathered context. If real incident data isn't available, say so and either ask the user for
it or produce a clearly-labeled example/template RCA with placeholder data so the layout can
still be reviewed.

If the active agent cannot access incident data directly, ask the user to provide:

- Incident id/title, service, status, and detection-to-resolution duration
- A rough timeline of what happened and when
- Any known contributing factors or suspected root cause
- Follow-up items already identified, with owners if known

### Manual Mode

Accept any of these user-provided formats:

- A pasted incident timeline or alert log
- Rough notes from an incident retro or standup
- A partial root-cause description
- A list of follow-up/action items

The user does not need to provide a complete story. Infer the strongest structure from what is
available, but do not invent missing timestamps, log contents, owners, or metrics.

If the input is too vague for a section, keep that section explicitly marked `Needs input`
rather than fabricating detail.

## Multi-Step Form Structure

Every RCA produced by this skill follows this exact structure, regardless of output format
(Markdown document or HTML form preview):

**Header**

- Incident Title
- Service / Signal — from `head.service` and `head.signal_type`
- Status — `head.status` (`open` / `investigating` / `resolved`)
- MTTR / Detection-to-Resolution — from the postmortem's `detection_to_resolution_seconds`
  (format as `Xh Ym`), or mark `Needs input` if the incident hasn't resolved yet

This prototype doesn't track a numeric 1–5 severity field — don't invent a P1–P4 mapping from
nothing. If the user states a severity, use it; otherwise omit the badge or mark it
`Needs input`.

**Section 1 — Incident Timeline (auto-populated)**

- A table/list of `Event`, `Time`, `Log snippet` rows, sourced from the incident's raw trace
  events (`detected`, `hypothesis`, `proposal_created`/`approved`/`rejected`,
  `action_executed`, `status_change`, `postmortem_generated`, etc.) — cite each row's `[seq N]`
- Preserve chronological order and include the actual recorded text (e.g. `hypothesis.headline`,
  a proposal's `current_payload`) where available instead of paraphrasing it

**Section 2 — 5 Whys Analysis / Root Cause Description**

- Walk the causal chain as five iterative "Why did this happen?" questions and answers, each one
  digging one level deeper than the last, grounded in the trace's own `hypothesis`/`postmortem`
  evidence — not invented reasoning
- Close with a concise root-cause paragraph that synthesizes the chain into the actual root
  cause (technical and/or process cause) — if a postmortem already exists, this should agree
  with (or explicitly note where it sharpens) `postmortem.root_cause`
- Capture any additional contributing factors that don't fit the main chain separately

**Section 3 — Actionable Prevention Items**

- A list of concrete follow-ups, each with: `Owner`, `Priority` (critical/high/medium/low), and
  a `Ticket link` (or "not yet filed" if none exists)
- Start from the postmortem's `follow_ups[]` and any `recommended_actions[]` on the latest
  hypothesis if present — prefer specific, verifiable actions ("add a connection-pool
  saturation alert at 80%") over vague ones ("improve monitoring")

## AI Auto-Fill Capability

When the user invokes "Auto-Generate with AI" (in the HTML preview) or asks the skill to
auto-draft the RCA:

- Draft each section from the incident's own recorded trace/postmortem gathered in Automatic
  Mode — timeline entries, a candidate 5-Whys chain, a draft root cause, and draft prevention
  items
- This is an AI-assisted first draft over evidence the system already recorded, never a final
  answer and never a re-investigation of the live target system — that reasoning already
  happened in `rca-agent.js` at incident time
- Clearly label AI-drafted content as a draft requiring human review before it's published or
  acted on — do not present an AI draft as a confirmed root cause
- If there isn't enough trace/postmortem context to draft a section responsibly, leave it as
  `Needs input` rather than inventing plausible-sounding but unverified detail

## Output File Workflow

When Automatic Mode is used and the result should be saved (not just shown in chat):

1. Detect the current repo root (e.g. `git rev-parse --show-toplevel`, or the workspace root if
   not a git repo).
2. Use `.claude/reports/rca/` as the output folder inside that root — this directory is covered
   by the repo's root `.gitignore` (`.claude/reports/`).
3. Create the folder if needed.
4. Write a Markdown file using a slugged, timestamped name: `YYYY-MM-DD-<incident-id>-rca.md`.
5. If that file already exists, use `YYYY-MM-DD-<incident-id>-rca-2.md`, then increment as
   needed.
6. Include the full structure from Multi-Step Form Structure above, using the Output Format
   template below.
7. In the chat response, provide the created file path and a one-line summary of the incident
   and root cause.

If the current directory is not inside a git repo and no clear workspace root can be found, ask
the user for the target location before writing.

Manual mode may also write to `.claude/reports/rca/` if the user asks for a file; otherwise it
can simply respond in chat.

If the active agent cannot write files, return the RCA content in chat and tell the user the
intended path.

## HTML Form Preview

When the user asks to see, preview, or build the RCA as a UI/form (not just a document):

- Produce a single self-contained HTML file (inline CSS, inline SVG icons, no external network
  dependencies) implementing the Header and Sections 1–3 exactly as described above, plus a
  prominent "Auto-Generate with AI" action.
- Match this prototype's own frontend visual language (`prototype/frontend/src`) rather than
  inventing new branding — check its existing color tokens/components before choosing colors.
- Simulate the AI auto-fill interaction client-side (e.g. a brief "Analyzing recorded
  trace…" state before populating the draft fields) since the preview has no live backend.
- Save the file outside version control (e.g. a scratch/output directory, or
  `.claude/reports/rca/`) and open it for the user if the agent can do so.

## Safety Rules

Strictly avoid exposing, in either the Markdown RCA or the HTML preview's mock data:

- Secrets, credentials, tokens, or API keys
- Customer names or account IDs
- Specific internal IP addresses or hostnames
- Sensitive infrastructure topology or proprietary service names beyond what's needed to
  understand the incident

Replace sensitive identifiers with neutral names such as `internal-auth-service`,
`payments-db`, `worker-node`, or `staging-cluster` when the real names would be sensitive. Keep
exact public technology names (PostgreSQL, Redis, AWS ECS, Kubernetes, etc.) when they aren't
sensitive — they make the RCA more useful, not less safe.

If a raw log snippet contains anything from the list above, redact it in place (e.g.
`token=***redacted***`) rather than dropping the whole line.

## Style Guidelines

Write in the blameless-postmortem tradition: focus on systems, signals, and process gaps, not
individual blame.

Prefer:

- Concrete timestamps, metrics, and log excerpts over vague summaries
- Root causes stated as system/process failures ("the alert threshold was never tuned after the
  last capacity change") rather than person failures ("someone forgot to...")
- Specific, ownable, verifiable prevention items

Avoid:

- Naming individuals as the cause of the incident
- Vague root causes ("human error", "bad luck")
- Prevention items with no owner or no way to verify completion
- Padding sections with filler when the honest answer is "needs input"

## Self-Review Before Finalizing

Before writing the output file or final response, silently check:

1. Does the header have Title, Service/Signal, Status, and MTTR (or `Needs input`)?
2. Is the timeline in chronological order and sourced from the real trace, not invented?
3. Does the 5 Whys chain actually reach a specific root cause, not just restate the symptom
   five times?
4. Does every prevention item have an owner and a priority?
5. Is any AI-drafted content clearly labeled as a draft?
6. Is anything sensitive (secrets, customer data, internal hostnames) exposed or unredacted?
7. Does the tone stay blameless throughout?

## Output Format

Always format the saved/returned RCA exactly like this:

```
## RCA: [Incident Title]

**Service:** [service] · **Status:** [status] · **MTTR:** [duration or "Needs input"]

### Incident Timeline

| Time | Event | Log snippet |
|------|-------|--------------|
| [timestamp] | [event] | [log excerpt or "—"] |

### 5 Whys Analysis

1. Why did [symptom] happen? → [answer]
2. Why did that happen? → [answer]
3. Why did that happen? → [answer]
4. Why did that happen? → [answer]
5. Why did that happen? → [answer]

**Root Cause:** [synthesized root cause paragraph]

**Contributing Factors:**
- [factor]

### Prevention Items

| Item | Owner | Priority | Ticket |
|------|-------|----------|--------|
| [action] | [owner] | [critical/high/medium/low] | [link or "not yet filed"] |
```
