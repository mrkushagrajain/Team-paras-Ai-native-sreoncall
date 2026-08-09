# Postmortem: Service Recommendation Incident inc-mslhunld-f596

**Incident:** inc-mslhunld-f596 · **Service:** recommendation · **Detection→Resolution:** 30s

## Timeline
- [seq 1] Incident detected with service recommendation showing no traffic.
- [seq 2] Incident status changed from open to investigating.
- [seq 3] First recovery check performed, status still bad.
- [seq 4] Flags were listed, revealing synthetic traffic was enabled.
- [seq 5] Log query performed for recommendation service errors, but no errors found.
- [seq 6] Search for traces on recommendation service errors returned no results.
- [seq 8] First recovery check showing status clean with current value.
- [seq 10] Incident status changed from investigating to resolved.

## Root cause
The root cause was related to the 'load generator traffic' flag being enabled, which paused traffic generation, simulating zero traffic for the recommendation service. [seq 4]

## Impact
The recommendation service experienced a complete halt in traffic, simulating a zero traffic scenario. However, there was no error recorded in the logs. [seq 1, seq 5]

## Action taken
The investigation determined that the load generator traffic flag was causing the issue, and normal traffic was restored after disabling it. [seq 4, seq 10 ]

## Evidence citations
- Incident detected with service recommendation showing no traffic. ([seq 1])
- Incident status changed from open to investigating. ([seq 2])
- First recovery check performed, status still bad. ([seq 3])
- Flags were listed, revealing synthetic traffic was enabled. ([seq 4])
- Log query performed for recommendation service errors, but no errors found. ([seq 5])
- Search for traces on recommendation service errors returned no results. ([seq 6])
- First recovery check showing status clean with current value. ([seq 8])
- Incident status changed from investigating to resolved. ([seq 10])
- Root cause related to load generator traffic flag. ([seq 4])
- No traffic detected for recommendation service due to simulation flag. ([seq 1])

## Follow-ups
- Investigate why the load generator traffic flag was not turned off after testing.
- Review flag management process to avoid future incidents.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhunld-f596.jsonl._
