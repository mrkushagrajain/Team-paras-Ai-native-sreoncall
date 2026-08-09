# Postmortem: Checkout Service Error Rate Anomaly Due to Fault Flags

**Incident:** inc-mslgsc3m-e014 · **Service:** checkout · **Detection→Resolution:** 15s

## Timeline
- [seq 1] Incident detection with error rate anomaly in checkout service.
- [seq 2] Incident status changed to investigating.
- [seq 16] Incident status changed to monitoring.
- [seq 18] Incident status changed to resolved.

## Root cause
Active fault injection flags 'paymentUnreachable' and 'cartFailure' caused simulated failures in dependent services, leading to the checkout error rate anomaly.

## Impact
The checkout service experienced elevated error rates affecting order processing possibly due to simulated dependency failures.

## Action taken
Fault injection flags 'paymentUnreachable' and 'cartFailure' were toggled off to stop simulated failures.

## Evidence citations
- Elevated error rate detected in checkout service at 0.1559. ([seq 1])
- Active fault injection flags 'paymentUnreachable' and 'cartFailure' were noted. ([seq 8])
- Logs showed no error entries for the checkout service during the incident. ([seq 4])
- Traces indicate activity without specific checkout errors. ([seq 5])

## Follow-ups
- Investigate why error logs were not recorded in logs query for better visibility.
- Review fault flag usage policies to minimize unintended impacts on production services.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslgsc3m-e014.jsonl._
