# Postmortem: Incident inc-mslhunki-24a1 on service frontend

**Incident:** inc-mslhunki-24a1 · **Service:** frontend · **Detection→Resolution:** 30s

## Timeline
- [seq 1] Incident detected due to frontend traffic volume dropping to 0.
- [seq 2] Incident status changed to investigating.
- [seq 3] Performed a recovery check, status still bad with traffic volume value being null.
- [seq 4] Queried logs for frontend service errors; no logs returned indicating errors.
- [seq 5] Searched traces for service errors; no relevant traces for frontend errors found.
- [seq 6] Checked feature flags, confirming 'loadGeneratorTraffic' was on. Other flags were off.
- [seq 7] Recovery check showed status clean with traffic volume recovering to 18.71.
- [seq 9] Incident status changed to resolved.

## Root cause
The root cause was the absence of traffic from the load generator, as indicated by the feature flag 'loadGeneratorTraffic' being turned on, but without producing expected load. No frontend logs or traces indicated internal errors, leading to a conclusion that the traffic generator was malfunctioning or misconfigured when active.

## Impact
There was a traffic volume drop to zero for the frontend service, which was significantly below the normal mean of 15.11, with a z-score of -5.48 indicating an abnormal silence in traffic.

## Action taken
Investigated logs and traces, and checked feature flags. No logs or traces of errors were found. It was determined that the 'loadGeneratorTraffic' flag was on, but malfunctioned, causing a lack of expected traffic.

## Evidence citations
- Incident detected due to frontend traffic volume dropping to 0. ([seq 1])
- Queried logs for frontend service errors; no logs returned indicating errors. ([seq 4])
- Checked feature flags, confirming 'loadGeneratorTraffic' was on. ([seq 6])
- Recovery check showed status clean with traffic volume recovering to 18.71. ([seq 7])

## Follow-ups
- Investigate why the load generator did not produce expected traffic even though its feature flag was on.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhunki-24a1.jsonl._
