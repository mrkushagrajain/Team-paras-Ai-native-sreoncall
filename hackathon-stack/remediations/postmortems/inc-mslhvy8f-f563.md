# Postmortem: Incident inc-mslhvy8f-f563 on service telemetry-docs resolved

**Incident:** inc-mslhvy8f-f563 · **Service:** telemetry-docs · **Detection→Resolution:** 30s

## Timeline
- [seq 1] Incident detected due to silence in telemetry-docs service with traffic volume at 0.
- [seq 2] Incident status changed from open to investigating.
- [seq 3] Recovery check found status still bad with current value null.
- [seq 4] Recovery check found status clean with current value 0.2.
- [seq 5] Recovery check confirmed status clean with current value 0.2.
- [seq 6] Incident status changed from investigating to resolved.

## Root cause
The incident was detected due to traffic volume in telemetry-docs dropping to 0, which was a deviation from the baseline (baseline_mean=0.1999947635259187, baseline_stddev=0.00028860496648836143) indicating silence. [seq 1]

## Impact
Service telemetry-docs experienced a complete drop in traffic volume temporarily, which was resolved within 30 seconds. [seq 1][seq 6]

## Action taken
The incident was quickly investigated and resolved as the recovery checks indicated a return to normal traffic volume levels. [seq 2][seq 4]

## Evidence citations
- Incident was detected due to traffic volume dropping to 0, indicating silence. ([seq 1])
- Incident status moved from open to investigating. ([seq 2])
- Recovery check status was still bad with current value null. ([seq 3])
- Recovery check status was clean with current value 0.2. ([seq 4])
- Status changed from investigating to resolved, completing resolution. ([seq 6])

## Follow-ups
- none identified

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhvy8f-f563.jsonl._
