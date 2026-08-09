# Postmortem: Postmortem for Incident inc-mslslqmt-0ac8 on Service telemetry-docs

**Incident:** inc-mslslqmt-0ac8 · **Service:** telemetry-docs · **Detection→Resolution:** 25s

## Timeline
- [seq 1] Incident detected due to traffic volume anomaly on telemetry-docs.
- [seq 2] Status changed to investigating.
- [seq 3] Recovery check indicated status still bad.
- [seq 4] Recovery check showed status as clean with current value 0.2.
- [seq 5] Recovery check confirmed status clean with current value 0.2.
- [seq 6] Status changed to resolved.

## Root cause
The incident was detected due to a sudden traffic silence indicated by a traffic volume of 0, which was significantly lower than the baseline mean. This triggered a z-score alert indicating a large deviation from normal behavior. No specific root cause determination is available in the trace logs.

## Impact
The telemetry-docs service experienced a traffic drop to zero, indicating a potential service unavailability or misreporting of traffic data. Detailed user impact is not provided in the trace logs.

## Action taken
Recovery was monitored through successive recovery checks indicating a return to acceptable traffic levels.

## Evidence citations
- The incident was detected due to traffic volume anomaly on telemetry-docs. ([seq 1])
- Status changed to investigating. ([seq 2])
- Recovery check indicated status still bad. ([seq 3])
- Recovery check showed status as clean with current value 0.2. ([seq 4])
- Recovery check confirmed status clean with current value 0.2. ([seq 5])
- Status changed to resolved. ([seq 6])

## Follow-ups
- Investigate underlying causes for traffic drop to zero.
- Improve alerting to better identify false positives in silence detection.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslslqmt-0ac8.jsonl._
