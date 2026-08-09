# Postmortem: Incident inc-mslh3wtu-e204: Elevated Error Rate in "ad" Service

**Incident:** inc-mslh3wtu-e204 · **Service:** ad · **Detection→Resolution:** 17s

## Timeline
- [seq 1] Service "ad" detected with elevated error rate of 0.09375, above the baseline.
- [seq 2] Incident investigation initiated.
- [seq 6] Historical incident data accessed for service "ad".
- [seq 4] Query executed to evaluate current error rates across services; "ad" service recorded error rate of 0.05.
- [seq 5] Flags related to the "ad" service were retrieved; `adFailure` flag was active.
- [seq 9] Hypothesis formed linking elevated error rates to active `adFailure` flag.
- [seq 11] Hypothesis submitted confirming high confidence in the fault injection mechanism as the root cause.
- [seq 13] `adFailure` flag deactivated, halting simulated failures.
- [seq 15] System recovery checks confirmed clean status of service.
- [seq 16] Incident marked as resolved following monitoring period.

## Root cause
The `adFailure` flag was activated, which simulated failures in the "ad" service, causing increased error rates. [seq 5]

## Impact
The "ad" service experienced an elevated error rate, affecting its normal operation. [seq 1, seq 4]

## Action taken
Deactivated the `adFailure` flag to stop simulated failures. [seq 13]

## Evidence citations
- Service "ad" detected with elevated error rate of 0.09375. ([seq 1])
- "ad" service recorded an error rate of 0.05 via metric query. ([seq 4])
- Active `adFailure` flag detected, simulating faults in the "ad" service. ([seq 5])
- Hypothesis confirmed that fault injection caused the elevated error rate. ([seq 11])

## Follow-ups
- Ensure monitoring includes changes to fault flags to avoid inadvertent activation.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslh3wtu-e204.jsonl._
