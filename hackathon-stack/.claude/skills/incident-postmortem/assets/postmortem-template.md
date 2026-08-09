# Postmortem: [Short, specific incident title]

**Status:** Draft / In Review / Final
**Severity:** SEV[1–4]
**Date of incident:** [YYYY-MM-DD]
**Author(s):** [Name(s)]
**Contributors:** [Anyone who helped write or review this]

## Summary

One or two sentences: what broke, for how long, and what the impact was. Someone should be able to read only this line and understand the shape of the incident.

> Example: *Checkout failed for ~8 minutes for all EU users after a canary deploy of payments-api was promoted before its error-rate spike was caught, due to an alert threshold set too high to detect it.*

## Impact

- **Duration:** [start] – [end] ([total time])
- **Users/customers affected:** [number, percentage, or segment]
- **Business impact:** [revenue, SLA breach, support ticket volume, reputational — whatever applies; say "none identified" if that's true rather than omitting the section]
- **Internal impact:** [if relevant — e.g. delayed another team's release]

## Timeline

All times in [timezone]. Facts only — no analysis here.

| Time | Event |
|---|---|
| HH:MM | ... |
| HH:MM | ... |

## Root cause & contributing factors

Describe the 2–5 systemic factors that combined to cause this incident. Use blameless, system-focused language throughout (see the skill's rewrite rule if drafting this section).

1. **[Factor 1]** — ...
2. **[Factor 2]** — ...
3. **[Factor 3]** — ...

## What went well

- ...
- ...

## What went wrong

- ...
- ...

## Where we got lucky

(Optional but valuable — things that could have made this worse but didn't, by chance rather than design.)

- ...

## Action items

| Action | Owner | Due date | Type |
|---|---|---|---|
| [Specific, concrete change] | [Name/team] | [Date] | Mitigative |
| [Specific, concrete change] | [Name/team] | [Date] | Preventative |

## Lessons learned

A short, narrative summary of the key takeaway(s) — the thing you'd want a new team member to know about this incident a year from now.

## Supporting data

Links to dashboards, logs, chat transcripts, or other raw material. Keep the main document readable; put verbose evidence here instead of inline.

- [Link]
- [Link]
