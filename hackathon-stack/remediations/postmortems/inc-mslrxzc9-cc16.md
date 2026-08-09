# Postmortem: False Positive Error Rate Spike in Recommendation Service Due to Reporting or Metric Issues

**Incident:** inc-mslrxzc9-cc16 · **Service:** recommendation · **Detection→Resolution:** 20s

## Timeline
- [seq 1] The error rate anomaly was detected in the recommendation service with a signal value of 1.
- [seq 2] Incident status changed from 'open' to 'investigating'.
- [seq 3] Recovery checks showed a 'clean' status, but current value remained 1.
- [seq 4] A tool call was made to list fault flags, indicating that all flags related to the recommendation service, including 'recommendationCacheFailure', were off.
- [seq 5] A metric query for the recommendation service indicated an actual error rate of ~0.0167, not matching the anomaly value.
- [seq 7] A search for error traces produced no results, with 1781 traces inspected.
- [seq 8] A log query for the recommendation service returned no error logs.
- [seq 9] An incident history search showed previous similar issues related to logging or metric capturing.
- [seq 16] Incident status changed from 'awaiting approval' to 'resolved'.

## Root cause
The discrepancy between the detected error rate and the actual metrics, absence of error traces and logs, and historical patterns suggest an anomaly in error reporting or metric capturing systems, rather than a genuine service fault.

## Impact
The incident resulted in a false alarm signaled by the error detection system, causing short-lived investigation efforts but no user impact as no actual service degradation was observed.

## Action taken
The incident was investigated, and a proposal for a code fix to address logging and metric system accuracy was created.

## Evidence citations
- The error rate anomaly was detected with a signal of 1 while baseline mean was 0.6865. ([seq 1])
- The status changed from 'open' to 'investigating'. ([seq 2])
- The recovery check reported a 'clean' status despite the value of 1. ([seq 3])
- The 'recommendationCacheFailure' flag was off, indicating no fault flag was active. ([seq 4])
- The query showed a current error rate of ~0.0167, much lower than the detected value of 1. ([seq 5])
- No error traces were found after inspecting 1781 traces. ([seq 7])
- No error logs were found in recent log query results. ([seq 8])
- Incident history highlighted similar past issues with error reporting accuracy. ([seq 9])
- The incident status was marked 'resolved'. ([seq 16])

## Follow-ups
- Investigate logging and metric systems for the recommendation service to ensure accurate error reporting and capture.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslrxzc9-cc16.jsonl._
