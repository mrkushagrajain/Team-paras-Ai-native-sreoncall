# Postmortem: Payment Service Error Rate Spike Due to Intentional Unavailability

**Incident:** inc-mslf8x2r-baad · **Service:** payment · **Detection→Resolution:** 15s

## Timeline
- [seq 1] Incident detected with high error rate in payment service.
- [seq 2] Status changed from open to investigating.
- [seq 7] Logs and traces did not provide conclusive error information.
- [seq 7] Flag 'paymentUnreachable' found set to on, indicating service unavailability.
- [seq 8] Hypothesis formulating action proposed to disable payment unavailability flag.
- [seq 11] Action executed to turn off the 'paymentUnreachable' flag.
- [seq 12] Status changed from investigating to monitoring.
- [seq 14] Incident resolved.

## Root cause
The 'paymentUnreachable' fault-injection flag for the payment service was set to 'on', causing the service to be intentionally unavailable and resulting in an increased error rate. [seq 7]

## Impact
The payment service experienced a spike in error rates due to its intentional unavailability, potentially affecting transactions requiring this service. [seq 1]

## Action taken
The 'paymentUnreachable' flag was turned off to restore service availability and normal operation. [seq 11]

## Evidence citations
- Incident detected with error rate increase. ([seq 1])
- No error logs found for the payment service. ([seq 4])
- No error traces found for the payment service. ([seq 5])
- 'paymentUnreachable' fault flag is set to 'on'. ([seq 6])

## Follow-ups
- Review the use and management of fault-injection flags to prevent unintended or prolonged disruptions.
- Investigate why detection mechanisms didn't flag the intentional unavailability earlier.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslf8x2r-baad.jsonl._
