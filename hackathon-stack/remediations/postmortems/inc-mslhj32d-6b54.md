# Postmortem: Incident inc-mslhj32d-6b54 on Service Quote

**Incident:** inc-mslhj32d-6b54 · **Service:** quote · **Detection→Resolution:** 30s

## Timeline
- [seq 1] Detected silence in traffic with a value of 0.
- [seq 2] Incident status changed from open to investigating.
- [seq 3] Recovery check determined status was still bad; current value was null.
- [seq 4] Recovery check showed status was clean with a current value of 0.4.
- [seq 6] Incident status changed from investigating to resolved.

## Root cause
The incident was caused by a detected silence in the traffic for the quote service where traffic volume dropped to 0, which deviated significantly from the baseline mean, likely due to an unknown transient issue.

## Impact
The service experienced a temporary drop in traffic volume to zero, which deviated from the expected baseline, suggesting a service disruption or monitoring anomaly.

## Action taken
The incident was monitored until normal traffic levels resumed and the status was clean.

## Evidence citations
- Detected silence in traffic with a value of 0. ([seq 1])
- Incident status changed from open to investigating. ([seq 2])
- Recovery check determined status was still bad; current value was null. ([seq 3])
- Recovery check showed status was clean with a current value of 0.4. ([seq 4])
- Incident status changed from investigating to resolved. ([seq 6])

## Follow-ups
- Investigate the cause of the silence in traffic to prevent similar incidents.
- Review alerting mechanisms to ensure accurate detection of service disruptions.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhj32d-6b54.jsonl._
