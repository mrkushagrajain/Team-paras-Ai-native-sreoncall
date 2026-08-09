# Postmortem: Error Rate Anomaly in Payment Service Due to 'paymentUnreachable' Flag

**Incident:** inc-mslgrowx-6551 · **Service:** payment · **Detection→Resolution:** 15s

## Timeline
- [seq 1] Detected increased error rate in the payment service.
- [seq 2] Incident status changed from open to investigating.
- [seq 4] Flag list checked; 'paymentUnreachable' was enabled.
- [seq 5] Incident history examined for correlation with past incidents.
- [seq 6] Queried logs for errors in the payment service, found none.
- [seq 7] Searched for error traces in the payment service, found none.
- [seq 12] 'paymentUnreachable' flag disabled, issue resolved.
- [seq 15] Incident marked as resolved.

## Root cause
The 'paymentUnreachable' fault injection flag was enabled, simulating the payment service being unavailable, causing a rise in error rates. [seq 8]

## Impact
The payment service experienced a rise in error rates while the 'paymentUnreachable' flag was enabled, leading to potential downtime for users attempting to make payments. [seq 8]

## Action taken
Disabled the 'paymentUnreachable' flag. [seq 12]

## Evidence citations
- Detected increased error rate in payment service. ([seq 1])
- 'paymentUnreachable' flag was enabled. ([seq 4])
- Queried logs; no errors found. ([seq 6])
- No error traces found in recent queries. ([seq 7])

## Follow-ups
- Investigate why 'paymentUnreachable' flag was enabled during production.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslgrowx-6551.jsonl._
