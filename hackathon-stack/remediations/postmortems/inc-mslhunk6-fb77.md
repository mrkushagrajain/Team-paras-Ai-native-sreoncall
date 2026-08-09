# Postmortem: Incident inc-mslhunk6-fb77 on Service Currency

**Incident:** inc-mslhunk6-fb77 · **Service:** currency · **Detection→Resolution:** 30s

## Timeline
- [seq 1] Issue detected due to traffic volume being 0 against a baseline mean of 0.630976017473418.
- [seq 2] Incident status changed from open to investigating.
- [seq 3] Recovery check indicated status was still bad and current value was null.
- [seq 4] Performed metric query to check the rate(traces_span_metrics_calls_total[2m]) across services.
- [seq 8] Recovery check reported status as clean with current value 0.5666666666666667.
- [seq 9] Final recovery check confirmed clean status with current value 0.5666666666666667.
- [seq 10] Incident status changed from investigating to resolved.

## Root cause
The trace does not provide explicit information about the root cause of the issue. Further investigation might be needed to determine specific causes.

## Impact
The currency service experienced a temporary drop in traffic volume, which could indicate that the service was not receiving or processing requests during the incident period. The exact impact on users or dependent services is not explicitly stated in the trace.

## Action taken
Service metrics were queried to diagnose the issue, and subsequent recovery was confirmed through status checks.

## Evidence citations
- Issue detected due to traffic volume being 0 against baseline mean. ([seq 1])
- Incident status changed from open to investigating. ([seq 2])
- Recovery check indicated status was still bad and current value was null. ([seq 3])
- Performed metric query to check service metrics rates. ([seq 4])
- Recovery check reported and confirmed clean status with value. ([seq 8])
- Final recovery check confirmed clean status. ([seq 9])
- Incident status changed to resolved. ([seq 10])

## Follow-ups
- Investigate potential causes for traffic drop to 0.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhunk6-fb77.jsonl._
