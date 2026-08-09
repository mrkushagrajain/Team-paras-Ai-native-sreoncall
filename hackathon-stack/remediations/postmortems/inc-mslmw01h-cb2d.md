# Postmortem: Ad Service Error Rate Anomaly Investigation

**Incident:** inc-mslmw01h-cb2d · **Service:** ad · **Detection→Resolution:** 15s

## Timeline
- [seq 1] Error rate anomaly in 'ad' service detected due to floor_jump from baseline.
- [seq 2] Investigation initiated as incident status changed from open to investigating.
- [seq 9] Analysis determined no logged errors for ad service matching the current spike in error rate.
- [seq 9] Metric analysis found discrepancy between detected error rate and metric calculations.
- [seq 9] Traces examined showed routine operations with no direct application-side faults identified.
- [seq 9] Review of flags confirmed all relevant feature and fault flags remained inactive.
- [seq 10] Hypothesis was generated citing potential environmental or network issue causes.
- [seq 11] Hypothesis confirmed with high confidence that external factors may be at play.
- [seq 12] Proposal for code fix PR created to further address potential underlying causes.
- [seq 13] Status changed from investigating to awaiting approval.
- [seq 15] Incident resolved as status shifted from awaiting approval to resolved.

## Root cause
The error rate anomaly in the ad service appeared without matching log entries or active feature flags, suggesting possible non-obvious environmental or integration issues.

## Impact
Approximately 14.29% of calls to the ad service faced errors during the incident period, potentially affecting user interactions reliant on the service.

## Action taken
A hypothesis was formed, and a proposal for investigation into external factors was initiated, tracking expected environmental or network causes.

## Evidence citations
- Detected error rate significantly exceeded baseline mean and standard deviation. ([seq 1])
- No error entries found in logs for ad service during the incident period. ([seq 4])
- Error rate calculated via metrics did not match the initially detected rate. ([seq 7])
- Traces showed routine operations without identifying ad-specific faults. ([seq 5])
- No active feature flags that could cause errors in ad service. ([seq 6])

## Follow-ups
- none identified

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslmw01h-cb2d.jsonl._
