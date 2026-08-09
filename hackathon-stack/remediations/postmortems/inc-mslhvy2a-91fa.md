# Postmortem: Traffic Volume Drop to Zero on Frontend Service

**Incident:** inc-mslhvy2a-91fa · **Service:** frontend · **Detection→Resolution:** 15s

## Timeline
- [seq 1] Traffic volume dropped to zero, triggering an incident detection due to z-score deviation from the baseline.
- [seq 2] Incident investigation began.
- [seq 3] Recovery checks performed, system found to be stable at a traffic volume of 14.95.
- [seq 5] Incident resolved as normal traffic levels were restored.

## Root cause
The trace does not provide specific details on the root cause of the traffic drop to zero. It only mentions 'silence' as a reason in the detection log, but no further information is available.

## Impact
The drop to zero in traffic volume potentially affected the frontend service availability transiently until recovery was confirmed.

## Action taken
Recovery checks were conducted until normal traffic levels were confirmed, leading to incident resolution.

## Evidence citations
- Traffic volume dropped to zero, triggering an incident detection due to z-score deviation from the baseline. ([seq 1])
- Incident investigation began. ([seq 2])
- Recovery checks performed, system found to be stable at a traffic volume of 14.95. ([seq 3])
- Incident resolved as normal traffic levels were restored. ([seq 5])

## Follow-ups
- Investigate the cause of the silence that resulted in traffic drop to zero.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhvy2a-91fa.jsonl._
