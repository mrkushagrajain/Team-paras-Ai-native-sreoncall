# Postmortem: Incident inc-mslhf7k0-fe9c on Service Telemetry-Docs

**Incident:** inc-mslhf7k0-fe9c · **Service:** telemetry-docs · **Detection→Resolution:** 30s

## Timeline
- [seq 1] Incident detected due to a sudden drop in traffic volume to zero.
- [seq 2] Status changed from open to investigating.
- [seq 3] Initial recovery check indicates status is still bad, with null current value.
- [seq 4] Tool called to list metric names during investigation.
- [seq 5] Recovery check shows status is clean with a current value of 0.2.
- [seq 6] Another recovery check confirms status is clean with current value of 0.2.
- [seq 7] Status changed from investigating to resolved.

## Root cause
The incident was caused by a sudden and unexplained drop in traffic volume to zero, suggesting a potential issue with the telemetry data or its processing.

## Impact
The telemetry-docs service experienced a period of silence, reflected in the z-score of -162.83, which is well below its normal operating baseline, affecting the visibility of telemetry data.

## Action taken
Investigation included listing metric names to diagnose the cause of silence, leading to resolution once data flow resumed.

## Evidence citations
- Incident was detected due to traffic volume dropping to zero. ([seq 1])
- Status changed from open to investigating. ([seq 2])
- Recovery check initially showed status as still bad with null current value. ([seq 3])
- A tool was called to list metric names during investigation. ([seq 4])
- Recovery check showed status as clean with current value of 0.2, indicating partial recovery. ([seq 5])
- Another recovery check confirmed status was clean with current value of 0.2. ([seq 6])
- Status was finally changed to resolved. ([seq 7])

## Follow-ups
- Investigate the cause for the sudden drop in traffic to prevent recurrence.
- Enhance monitoring to quickly identify similar issues in the future.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhf7k0-fe9c.jsonl._
