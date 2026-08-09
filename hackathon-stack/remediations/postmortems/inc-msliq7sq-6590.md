# Postmortem: Incident inc-msliq7sq-6590 on Checkout Service: High Error Rate

**Incident:** inc-msliq7sq-6590 · **Service:** checkout · **Detection→Resolution:** 15s

## Timeline
- [seq 1] Detection of elevated error rate in checkout service with error rate 0.5.
- [seq 2] Incident status changed to investigating.
- [seq 4] Flag states retrieved: 'adFailure' flag was on.
- [seq 5] Logs queried for errors in checkout service, returning no error logs.
- [seq 6] Traces searched, revealing short duration traces initiated by load-generator.
- [seq 7] Incident history verified for checkout service showing ongoing investigation.
- [seq 8] Hypothesis suggested adFailure flag causing error under load.
- [seq 12] Action taken to disable 'adFailure' flag.
- [seq 14] Recovery check status confirmed clean.
- [seq 15] Incident status changed to resolved.

## Root cause
The root cause was the 'adFailure' fault flag being active, which caused errors in the ad service impacting the checkout service, particularly under load from the load generator. [seq 8, seq 10, seq 12]

## Impact
The checkout service experienced an elevated error rate of 0.5, as detected initially. [seq 1] This likely impacted users' ability to complete the checkout process successfully, although specific user impact details are not noted in the trace.

## Action taken
The 'adFailure' flag was turned off, leading to resolution. [seq 12]

## Evidence citations
- Elevated error rate detected in checkout service. ([seq 1])
- 'adFailure' fault flag was on. ([seq 4])
- No error logs detected. ([seq 5])
- Short duration traces from load-generator observed. ([seq 6])
- Ongoing incident investigation for checkout service. ([seq 7])

## Follow-ups
- Investigate why the 'adFailure' flag was unnecessarily active and implement controls to prevent similar issues.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-msliq7sq-6590.jsonl._
