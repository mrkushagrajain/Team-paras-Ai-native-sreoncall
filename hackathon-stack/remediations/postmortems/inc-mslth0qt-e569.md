# Postmortem: Incident inc-mslth0qt-e569: Telemetry-docs Service Traffic Anomaly

**Incident:** inc-mslth0qt-e569 · **Service:** telemetry-docs · **Detection→Resolution:** 1s

## Timeline
- [seq 1] Anomaly detected in telemetry-docs service due to zero traffic volume, while baseline mean was 0.19985818864063348.
- [seq 2] Incident status changed to investigating.
- [seq 3] Recovery check shows status clean with current traffic value returning to 0.2.
- [seq 5] Incident status changed from investigating to resolved.

## Root cause
The incident was triggered due to an unexpected drop in traffic volume to zero, which deviated significantly from the baseline mean traffic volume.

## Impact
The telemetry-docs service experienced a temporary traffic drop to zero, suggesting potential service silence during this period.

## Action taken
The status was monitored and upon confirming recovery of traffic volume, the incident was resolved with no further action required.

## Evidence citations
- Anomaly detected due to zero traffic volume. ([seq 1])
- Investigation was initiated for the incident. ([seq 2])
- Recovery check reported traffic value back to 0.2, indicating recovery. ([seq 3])
- Incident was resolved after investigation showed no ongoing issues. ([seq 5])

## Follow-ups
- none identified

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslth0qt-e569.jsonl._
