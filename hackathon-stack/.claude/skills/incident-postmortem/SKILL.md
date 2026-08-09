---
name: incident-postmortem
description: Write, structure, or review blameless incident postmortems (also called post-incident reviews, RCAs, or retros) for outages, bugs, security incidents, or operational failures. Use this any time the user mentions a postmortem, post-incident review, RCA, root cause analysis, incident retro, "what went wrong" writeup, or asks to document/analyze an outage or incident — even if they don't use the word "postmortem" explicitly (e.g. "help me write up this outage", "we need to document why the deploy failed", "draft an incident report"). Also use it to critique an existing postmortem draft, run a Five Whys or contributing-factors analysis, turn a raw incident timeline/chat log into a structured writeup, or generate action items from an incident. Covers blameless-language rewriting, severity classification, timeline reconstruction, and templates modeled on Google SRE's postmortem culture.
---

# Incident Postmortem

Helps produce blameless, systems-focused postmortems that teams actually read and act on, rather than documents that get written once and never referenced again (the single biggest failure mode of postmortem programs).

## Why this shape, not just "write a report"

A postmortem has one job: reduce the odds that a similar failure happens again, and spread that learning past the people who lived through it. Two things sink that goal, and this skill exists to prevent them:

1. **Blame.** The moment a postmortem reads like an accusation, people stop being honest in the next one. Engineers omit details, soften timelines, or avoid writing postmortems at all. The fix isn't tone-policing — it's *language*: describe what the system made easy or likely, not what a person did wrong.
2. **No follow-through.** A postmortem with a root cause and no owned, dated action items is a eulogy, not a tool for improvement. Every postmortem this skill produces ends with concrete next steps, not just an explanation.

## Workflow

### 1. Figure out what you're working with

- **Raw material exists** (chat logs, monitoring screenshots, a timeline someone pasted in, an existing draft) → read it directly, don't ask the person to re-type what's already in front of you.
- **Nothing written yet** → ask for the essentials before drafting. Don't ask everything at once; the shortest useful set is:
  - What broke, and how was it detected (alert, customer report, internal discovery)?
  - Roughly when did it start and end?
  - Who was involved in responding (roles, not blame — "on-call engineer," "database team")?
  - What was the customer/business impact?
  If the person is in a hurry or clearly just wants a skeleton to fill in later, give them the template (see `assets/postmortem-template.md`) instead of interrogating them.
- **Reviewing an existing draft** → skip straight to the Review Checklist below.

### 2. Classify severity (if not already given)

A quick, consistent scale keeps postmortems comparable across a team. If the user has their own scale, use it. Otherwise offer this default:

| Severity | Definition |
|---|---|
| SEV1 | Full outage or data loss/corruption affecting most users; all hands, immediate response |
| SEV2 | Significant degradation or partial outage affecting a meaningful subset of users |
| SEV3 | Minor, contained impact — a workaround exists, or it's limited to a small user segment |
| SEV4 | Near-miss or internal-only impact; written up mainly for the learning value |

### 3. Reconstruct the timeline before analyzing causes

Causal analysis done before the timeline is settled tends to anchor on whatever explanation surfaces first. Build the timeline as a straightforward sequence of timestamped, factual events — no interpretation yet:

```
14:02 UTC  Deploy of payments-api v2.14.3 begins (canary 5%)
14:04 UTC  Error rate on payments-api canary crosses 2% (no alert fires — threshold set at 5%)
14:11 UTC  Canary promoted to 100% traffic
14:13 UTC  Customer support receives first failed-checkout reports
14:19 UTC  On-call engineer paged via manual escalation from support
14:26 UTC  Root cause identified: canary alert threshold too high to catch this class of error
14:31 UTC  Rollback initiated
14:34 UTC  Error rate returns to baseline
```

Only once the timeline is agreed on should you move to contributing factors. This mirrors how Google's SRE postmortems are structured, and it's what keeps a group from converging on a story before the facts are in.

### 4. Find contributing factors, not a single root cause

Real incidents are almost never one thing — they're a small number of independent weaknesses that had to line up. Push past the first plausible answer using one of:

- **Five Whys**: ask "why" repeatedly, but stop when the answer becomes a systemic/process gap rather than a person's decision. If a "why" chain ends at "the engineer should have known better," that's a sign to keep going — the real answer is usually something like "there was no automated check for this."
- **Fishbone/categories**: sort contributing factors into buckets like tooling, process, communication, testing/monitoring gaps, and external dependencies. Useful when multiple unrelated weaknesses combined.

Aim for 2–5 contributing factors. If you land on exactly one and it's phrased as a root cause, double check it isn't hiding a second or third factor (e.g. "the deploy broke it" is rarely complete — also ask why the safety net that should have caught it didn't).

### 5. Write it in blameless language

This is the highest-leverage rewrite in the whole document. Apply it to every sentence describing an action someone took.

**Rewrite rule:** replace "[Person] did [X]" with "[System/process] made [X] the easy or likely path."

| Blaming | Blameless |
|---|---|
| "The on-call engineer missed the alert." | "The alert was one of 40 that fired that hour, and nothing distinguished it as critical." |
| "Priya deployed without running the test suite." | "The deploy pipeline allowed a deploy to proceed without the test suite completing." |
| "The team should have caught this in review." | "Code review didn't flag this because the reviewer had no visibility into the downstream service's rate limits." |

Blameless does not mean vague or consequence-free — it means the fix targets the system, not a performance conversation with an individual. Keep names in the timeline (facts) but keep judgment out of the analysis (interpretation).

### 6. Generate action items — the part that actually prevents recurrence

Every postmortem needs at least one action item; most need several. For each one, capture:

- **What**: a specific, concrete change — not "improve monitoring," but "add an alert on canary error rate >1% sustained for 2 minutes"
- **Owner**: a named person or team, not "the team" in the abstract
- **Due date**: a real date, not "soon"
- **Type**: `mitigative` (reduces impact/detection time of this specific failure next time) or `preventative` (addresses the class of failure so it can't recur the same way)

Separating mitigative from preventative matters: mitigative items are cheap and should ship fast; preventative items are often bigger investments that need prioritization against other work, and calling that out explicitly helps them actually get scheduled instead of quietly dropped.

### 7. Include "what went well"

Skipping this is a common mistake — it's not filler. Naming what worked (fast detection, a runbook that held up, good cross-team communication) reinforces behavior worth repeating and keeps the document from reading as pure failure analysis, which helps it get read.

## Output structure

Use `assets/postmortem-template.md` as the base structure unless the user's org has its own template — if they paste one in or reference an existing doc's format, match that instead of imposing this one. The template's section order is deliberate (impact and timeline before analysis, analysis before action items) — don't reorder it without a reason.

For the deliverable itself: default to a markdown file unless the user asks for a Word document or another format. If they want a polished, shareable document, use the docx skill on top of this content rather than reinventing formatting here.

## Review Checklist (when critiquing an existing postmortem)

Walk through in this order and flag what's missing or weak — don't just rewrite silently, tell the user what you changed and why:

1. **Blame check** — any sentence that names a person as the cause rather than a factor? Rewrite per Section 5.
2. **Timeline check** — is it timestamped and factual, with no analysis mixed in?
3. **Single-cause check** — does it stop at one root cause where multiple factors probably contributed?
4. **Action item check** — does every item have an owner and a due date? Is "we'll be more careful" masquerading as an action item? (It's not one — flag it and ask what concrete change would prevent this.)
5. **Audience check** — could someone on a different team who wasn't involved understand what happened and why it matters to them? Google's guidance is to write for "the widest possible audience that would benefit" — jargon or tribal knowledge without context fails this.
6. **What-went-well check** — is anything positive captured, or does it read as pure failure?

## A note on scope

Not every incident needs the full treatment. A near-miss with no customer impact might only need a lightweight writeup (timeline + one or two contributing factors + a couple of action items) rather than the full template. If the user signals this is minor, don't force the heavyweight structure — ask, or default to a shorter version and offer to expand it.
