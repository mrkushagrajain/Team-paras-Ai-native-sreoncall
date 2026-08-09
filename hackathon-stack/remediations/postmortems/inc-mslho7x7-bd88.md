# Postmortem: Load Generator Traffic Stoppage Due to Misconfiguration of Traffic Flag

**Incident:** inc-mslho7x7-bd88 · **Service:** load-generator · **Detection→Resolution:** 30s

## Timeline
- [seq 1] Incident detected with traffic volume at zero.
- [seq 2] Status changed to investigating.
- [seq 3] Recovery check confirmed status still bad.
- [seq 5] Flags listed; `loadGeneratorTraffic` was "on".
- [seq 6] No error logs found for load-generator entity.
- [seq 7] No relevant error traces found for load-generator entity.
- [seq 8] Initial investigation suggested traffic generation misconfiguration.
- [seq 12] Flag `loadGeneratorTraffic` toggled off as a potential fix.
- [seq 14] Flag `loadGeneratorTraffic` toggled back on to reset configuration.
- [seq 16] Recovery checks showed traffic values returning to baseline.
- [seq 18] Status changed to resolved.

## Root cause
The root cause was a misconfiguration where the `loadGeneratorTraffic` flag was on, indicating traffic should be generated, but no actual traffic was being sent. The lack of error logs or traces suggests a silent failure in logic rather than an overt malfunction. [seq 5] [seq 6] [seq 7]

## Impact
The impact was a complete halt of synthetic traffic generation from the load generator, although no user-facing services were directly impacted as this was an internal load measurement tool. [seq 1]

## Action taken
Toggled the `loadGeneratorTraffic` flag off and on to reset the misconfiguration. [seq 12] [seq 14]

## Evidence citations
- Traffic volume detected at zero with loadGeneratorTraffic flag on. ([seq 1])
- No error logs found for the load-generator entity. ([seq 6])
- No relevant error traces found for the load-generator entity. ([seq 7])

## Follow-ups
- Investigate the load-generator configuration logic to identify why traffic generation silently failed.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslho7x7-bd88.jsonl._
