# Postmortem: Incident inc-mslhlni9-2d0d Postmortem: frontend-web Service Traffic Drop to Zero

**Incident:** inc-mslhlni9-2d0d · **Service:** frontend-web · **Detection→Resolution:** 150s

## Timeline
- [seq 1] Incident detected: frontend-web traffic volume dropped to zero.
- [seq 2] Incident status changed from open to investigating.
- [seq 3] Recovery checks show status still bad, current value unknown.
- [seq 4] Queried logs for errors in frontend-web with no results returned indicating error logging issue.
- [seq 5] Searched for error traces related to frontend-web, found multiple trace IDs but no direct cause of traffic drop.
- [seq 6] Flags listed to check for active error-inducing features; none relevant flags were active.
- [seq 7] Retrieved incident history for frontend-web service with no pertinent insights.
- [seq 8] Recovery checks continued showing status still bad with slight variations in current value.
- [seq 16] Recovery checks showed status clean with current value at 3.43, marking system recovery.
- [seq 18] Incident status changed from investigating to resolved, marking the end of the incident.

## Root cause
The root cause was not definitively identified; the key symptom was a traffic volume drop to zero combined with silent loggings during the incident period, which were rectified without configuration or flag changes. This suggests temporary external or environmental factors could be involved.

## Impact
The incident resulted in a complete drop in traffic volume for the frontend-web service, denoted by a z-score of -4.5, indicating a significant deviation from baseline traffic levels.

## Action taken
Log and trace queries were conducted to determine the cause of zero traffic, and a check was conducted to ensure no error-inducing features were active through the feature flags.

## Evidence citations
- Incident detected: frontend-web traffic volume dropped to zero. ([seq 1])
- Incident status changed from open to investigating. ([seq 2])
- Recovery checks show status still bad, current value unknown. ([seq 3])
- Queried logs for errors in frontend-web with no results returned indicating error logging issue. ([seq 4])
- Searched for error traces related to frontend-web, found multiple trace IDs but no direct cause of traffic drop. ([seq 5])
- Flags listed to check for active error-inducing features; none relevant flags were active. ([seq 6])
- Retrieved incident history for frontend-web service with no pertinent insights. ([seq 7])
- Recovery checks showed status clean with current value at 3.43, marking system recovery. ([seq 16])
- Incident status changed from investigating to resolved, marking the end of the incident. ([seq 18])

## Follow-ups
- Investigate silent logging issue during incident to ensure errors are captured for analysis in future incidents.
- Monitor environmental and external factors that could have affected the traffic flows temporarily, leading to sudden drops.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhlni9-2d0d.jsonl._
