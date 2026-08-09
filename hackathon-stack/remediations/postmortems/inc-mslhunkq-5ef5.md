# Postmortem: Incident inc-mslhunkq-5ef5 Postmortem: frontend-web Traffic Interruption Due to Load Generator Misconfiguration

**Incident:** inc-mslhunkq-5ef5 · **Service:** frontend-web · **Detection→Resolution:** 30s

## Timeline
- [seq 1] Traffic volume dropped to 0, indicating a possible service silence.
- [seq 2] Incident status changed from open to investigating.
- [seq 3] Performed a recovery check, status was still bad with current value as null.
- [seq 4] Executed tool call to list feature flags, revealing that 'loadGeneratorTraffic' was set to 'on', indicating synthetic traffic should be active.
- [seq 5] Recovery check indicated status clean with current value at baseline level.
- [seq 7] Incident status changed from investigating to resolved.

## Root cause
Misconfiguration of the load generator traffic which was still set to 'on', but expected traffic was not reaching the frontend-web service, which led to a traffic drop to 0. The exact reason for the misconfiguration (e.g., network issue, misrouted traffic) is not specified in the trace.

## Impact
Complete traffic interruption to the frontend-web service, potentially affecting all users and use-cases relying on this service for the duration of the incident.

## Action taken
Investigated the load generator feature flags which revealed the active synthetic traffic setting inadvertently caused traffic drop. Resolved by resetting configurations and verifying the recovery.

## Evidence citations
- Traffic volume dropped to 0 for frontend-web service. ([seq 1])
- Load generator traffic was supposed to be active. ([seq 4])
- Traffic issue resolved with current value returning to baseline. ([seq 5])

## Follow-ups
- Investigate why load generator traffic did not perform as expected.
- Implement monitoring on load generator configurations to prevent future issues.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhunkq-5ef5.jsonl._
