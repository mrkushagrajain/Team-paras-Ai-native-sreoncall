# Postmortem: Incident inc-mslspuml-6001: Discrepancy in Error Rate Reporting for 'ad' Service

**Incident:** inc-mslspuml-6001 · **Service:** ad · **Detection→Resolution:** 15s

## Timeline
- [seq 1] Incident detected with high error rate in 'ad' service.
- [seq 2] Status changed from open to investigating.
- [seq 4] Logs queried for 'ad' service returned no error logs.
- [seq 5] Traces searched for 'ad' service returned no error traces.
- [seq 6] All fault flags related to 'ad' service were verified as off.
- [seq 7] Error rate metrics examined showed consistently zero errors.
- [seq 9] Hypothesis submitted noting possible monitoring misreporting.
- [seq 12] Status changed to awaiting approval.
- [seq 14] Status changed to resolved.

## Root cause
The root cause appears to be a misreporting or transient glitch in monitoring, as logs, traces, and metrics did not support an actual error surge.

## Impact
The 'ad' service was inaccurately reported to have a high error rate with no actual service degradation occurring. No user impact was found.

## Action taken
Hypothesis of monitoring misreporting was submitted and a proposal for verification of monitoring setup was created.

## Evidence citations
- Incident detected with high error rate in 'ad' service. ([seq 1])
- Logs queried for 'ad' service returned no error logs. ([seq 4])
- Traces searched for 'ad' service returned no error traces. ([seq 5])
- All fault flags related to 'ad' service were verified as off. ([seq 6])
- Error rate metrics examined showed consistently zero errors. ([seq 7])
- Hypothesis submitted noting possible monitoring misreporting. ([seq 9])

## Follow-ups
- Verify the correctness and configuration of PromQL queries and monitoring systems.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslspuml-6001.jsonl._
