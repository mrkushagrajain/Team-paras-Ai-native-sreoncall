# Postmortem: Incident inc-mslhzsqe-850e on service ad

**Incident:** inc-mslhzsqe-850e · **Service:** ad · **Detection→Resolution:** 270s

## Timeline
- [seq 1] Incident detection due to zero traffic volume in ad service.
- [seq 2] Incident status changed from open to investigating.
- [seq 3] Initial recovery check showed issue was still present.
- [seq 4] Flags were listed to check potential configurations; loadGeneratorTraffic was active.
- [seq 5] Queried error logs for ad service, returned without results.
- [seq 6] Metrics query showed ad service with lower trace rate compared to other services.
- [seq 7] Second recovery check showed issue was still present.
- [seq 8] Another recovery check, issue persisted.
- [seq 9] Continued recovery checks persist issue state.
- [seq 10] Initial recovery showed signs of improvement.
- [seq 11] Recovery checks intermittently return to problematic state.
- [seq 12] Consistent recovery towards normal traffic volume began.
- [seq 13] Recovery successful, steady normal traffic volume achieved.
- [seq 14] Incident status changed from investigating to resolved.

## Root cause
The root cause was not definitively determined. The issue resolved without direct intervention while examining flags and metrics.

## Impact
Traffic volume to the ad service dropped to zero temporarily, potentially impacting ads served during this window.

## Action taken
Examination of feature flags and metrics monitoring, though no direct action resolved the incident.

## Evidence citations
- Incident detection due to zero traffic volume in ad service. ([seq 1])
- Incident status changed from open to investigating. ([seq 2])
- Initial recovery check showed issue was still present. ([seq 3])
- Flags were listed to check potential configurations; loadGeneratorTraffic was active. ([seq 4])
- Queried error logs for ad service, returned without results. ([seq 5])
- Metrics query showed ad service with lower trace rate compared to other services. ([seq 6])
- Second recovery check showed issue was still present. ([seq 7])
- Signs of improvement in recovery check occurred intermittently. ([seq 12])
- Incident status changed from investigating to resolved. ([seq 14])

## Follow-ups
- Investigate potential root causes and monitor flags more closely.
- Review alert thresholds for traffic volume to prevent false positives or late detections.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhzsqe-850e.jsonl._
