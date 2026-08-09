# Postmortem: Incident inc-mslhzsrj-21e2 Postmortem on Service frontend-web

**Incident:** inc-mslhzsrj-21e2 · **Service:** frontend-web · **Detection→Resolution:** 378s

## Timeline
- [seq 1] Incident detected with zero traffic volume on frontend-web, deviating significantly from the baseline.
- [seq 2] Investigation into the incident was initiated.
- [seq 3] Initial recovery check showed the status as still bad with current value as null.
- [seq 4] Metric query returned success however, no results indicating traffic.
- [seq 5] Feature flags were checked; 'loadGeneratorTraffic' was turned on, suggesting synthetic traffic was expected.
- [seq 10] 2026-08-09T07:44:28.991Z Recovery check indicated status clean with traffic volume back to baseline.
- [seq 20] 2026-08-09T07:45:30.368Z The incident was resolved.

## Root cause
The 'loadGeneratorTraffic' flag was on, suggesting a dependency on synthetic traffic which was not present despite the flag's status, leading to zero traffic detection initially. The traffic recovery suggests an issue related to synthetic traffic injection or a brief interruption.

## Impact
The frontend-web service experienced a disruption in expected traffic, showing zero volume at one point, potentially affecting user access or automated testing.

## Action taken
Investigation confirmed the issue and a series of recovery checks were performed, ultimately indicating a return to normal traffic levels.

## Evidence citations
- The incident was detected with zero traffic volume on the frontend-web service. ([seq 1])
- Investigation into the incident was initiated. ([seq 2])
- Initial recovery check showed the status as still bad with current value as null. ([seq 3])
- Metric query returned success however, no results indicating traffic. ([seq 4])
- Feature flags were checked; 'loadGeneratorTraffic' was turned on. ([seq 5])
- Recovery check indicated status clean with traffic volume back to baseline. ([seq 10])
- The incident was resolved. ([seq 20])

## Follow-ups
- Investigate why the 'loadGeneratorTraffic' did not result in expected synthetic traffic.
- Check for similar pattern incidents in the incident history.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhzsrj-21e2.jsonl._
