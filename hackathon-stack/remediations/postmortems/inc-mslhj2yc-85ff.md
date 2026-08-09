# Postmortem: Incident inc-mslhj2yc-85ff Postmortem

**Incident:** inc-mslhj2yc-85ff · **Service:** ad · **Detection→Resolution:** 15s

## Timeline
- [seq 1] The incident was detected due to 0 traffic volume on service ad, with a z-score of -3.49 indicating silence.
- [seq 2] Status changed from open to investigating.
- [seq 3] First recovery check indicated a clean status with traffic value at 0.75.
- [seq 4] Second recovery check confirmed clean status with traffic value at 0.75.
- [seq 5] Status changed from investigating to resolved.

## Root cause
The incident was triggered by silence in traffic volume as indicated by zero traffic at detection with metrics deviating significantly from the baseline.

## Impact
During the incident, traffic to the ad service dropped to zero temporarily, which could have impacted any operations relying on the service.

## Action taken
The team conducted recovery checks and confirmed the service returned to normal before resolving.

## Evidence citations
- The incident was detected due to 0 traffic volume on service ad with a significant z-score indicating silence. ([seq 1])
- First recovery check showed clean status, indicating return to normal traffic volume. ([seq 3])
- Second recovery check confirmed continued clean status with normal traffic volume. ([seq 4])

## Follow-ups
- Investigate root cause of traffic silence
- Implement alerts for similar patterns of anomalies

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhj2yc-85ff.jsonl._
