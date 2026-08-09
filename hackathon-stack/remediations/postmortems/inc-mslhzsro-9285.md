# Postmortem: Incident inc-mslhzsro-9285 on Load-Generator Service

**Incident:** inc-mslhzsro-9285 · **Service:** load-generator · **Detection→Resolution:** 270s

## Timeline
- [seq 1] Incident detected with traffic volume at 0, deviation from baseline observed.
- [seq 2] Incident status changed from open to investigating.
- [seq 3] Recovery check showed status still bad with current value null.
- [seq 4] Metric queried to check span metrics rates by service.
- [seq 5] Flags list retrieved; load generator traffic flag was on.
- [seq 6] Subsequent recovery check indicated status still bad.
- [seq 7] Repeated recovery check indicated status still bad.
- [seq 8] Continued recovery check showed status still bad.
- [seq 9] Recovery check status became clean with a value of approximately 2.07.
- [seq 10] Another recovery check briefly indicated status still bad.
- [seq 11] Recovery check status returned to clean with a value of approximately 1.73.
- [seq 12] Final recovery check showed status remained clean.
- [seq 13] Incident status changed from investigating to resolved.

## Root cause
The root cause was a temporary anomaly in the load-generator traffic volume, potentially linked to feature flag configurations. The 'loadGeneratorTraffic' flag was confirmed as enabled, yet the incident involved a traffic drop to 0 [seq 1, 5].

## Impact
The service load-generator experienced a temporary drop in synthetic traffic to 0, differing significantly from the expected baseline, detected due to a significant z-score deviation [seq 1]. This anomaly affected the reliability of load generation activities during the incident period.

## Action taken
Investigated feature flags and monitored recovery checks until incident resolved [seq 2-13].

## Evidence citations
- Traffic volume at 0 was detected with z-score of -6.7, deviating from baseline. ([seq 1])
- Load generator traffic flag was enabled. ([seq 5])
- Incident status changed to resolved. ([seq 13])

## Follow-ups
- Investigate potential causes for traffic volume anomaly despite 'loadGeneratorTraffic' flag being on.
- Ensure additional monitoring and alerts for substantial traffic deviations.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhzsro-9285.jsonl._
