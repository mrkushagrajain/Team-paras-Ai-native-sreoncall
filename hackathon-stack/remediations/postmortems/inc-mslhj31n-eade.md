# Postmortem: Traffic Volume Drop to Zero on frontend-web

**Incident:** inc-mslhj31n-eade · **Service:** frontend-web · **Detection→Resolution:** 15s

## Timeline
- [seq 1] Traffic volume for service frontend-web dropped to zero, detected due to z-score deviation from baseline.
- [seq 2] Incident investigation started for frontend-web.
- [seq 3] Recovery check shows traffic volume returned to normal levels.
- [seq 5] Investigation concluded and incident marked as resolved.

## Root cause
The root cause of the incident is not specified in the trace. The incident was detected by a drop in traffic volume to zero, but the specific reason for this change remains unclear.

## Impact
The traffic volume for the frontend-web service was at zero, which deviates significantly from the expected baseline mean of 6.761. The impact on users was likely service unavailability during the incident.

## Action taken
The incident was investigated, and during this time, the traffic volume recovered to normal levels as indicated by recovery checks.

## Evidence citations
- Traffic volume dropped to zero, deviating from baseline. ([seq 1])
- Incident investigation started. ([seq 2])
- Traffic volume returned to normal levels. ([seq 3])
- Incident marked as resolved. ([seq 5])

## Follow-ups
- Investigate the root cause of the traffic volume drop to prevent future occurrences.
- Implement additional monitoring to better understand the cause of silence-related traffic drops.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhj31n-eade.jsonl._
