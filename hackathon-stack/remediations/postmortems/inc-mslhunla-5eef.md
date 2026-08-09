# Postmortem: Incident inc-mslhunla-5eef on Service Quote Resolved

**Incident:** inc-mslhunla-5eef · **Service:** quote · **Detection→Resolution:** 30s

## Timeline
- [seq 1] Detected service quote traffic volume at 0, baseline mean 0.329.
- [seq 2] Status changed from open to investigating.
- [seq 3] Recovery check indicates status still bad, current value null.
- [seq 4] Metric query shows service quote traffic rate at 0.55.
- [seq 5] Inspection of feature flags identifies loadGeneratorTraffic is on.
- [seq 6] Recovery check shows status clean, current value 0.55.
- [seq 8] Status changed from investigation to resolved.

## Root cause
Load generator traffic was enabled, which simulated the traffic values reaching 0 initially detected.

## Impact
The service quote experienced a simulated drop in traffic to 0, causing monitoring alerts due to enabled traffic generation for testing purposes.

## Action taken
The investigation identified load generator traffic as the cause, which was not necessarily an issue but a test condition. No remedial action was required beyond verification.

## Evidence citations
- Service traffic volume was 0 at detection, below baseline. ([seq 1])
- A metric check showed the traffic rate corrected to 0.55. ([seq 4])
- Load generator flag was on during investigation. ([seq 5])
- Recovery checks confirmed the fix with a stable traffic rate. ([seq 6])

## Follow-ups
- Review alert configurations to avoid false alarms during testing with similar simulations.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhunla-5eef.jsonl._
