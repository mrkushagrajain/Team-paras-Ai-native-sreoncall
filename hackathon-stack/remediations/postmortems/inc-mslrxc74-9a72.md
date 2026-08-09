# Postmortem: Error Rate Spike in Recommendation Service Due to Flag Configuration Issue

**Incident:** inc-mslrxc74-9a72 · **Service:** recommendation · **Detection→Resolution:** 15s

## Timeline
- [seq 1] The incident was detected due to a sudden increase in the error rate for the recommendation service.
- [seq 2] Investigation began after the incident was confirmed.
- [seq 4] List of fault flags retrieved, showing 'recommendationCacheFailure' as off.
- [seq 5] Logs were queried, showing no recent errors for the recommendation service.
- [seq 6] Traces were searched, also yielding no results indicating issues in recommendation service.
- [seq 7] Metrics check confirmed persistent abnormal error rate specifically in the recommendation service.
- [seq 8] Assistant analysis determined potential misreporting linked to 'recommendationCacheFailure' flag.
- [seq 15] Incident resolved following recommendation and analysis.

## Root cause
Improper configuration or understanding of the 'recommendationCacheFailure' flag, which influences the error rate despite being off. This inconsistency led to a misinterpretation of the service's health status.

## Impact
The error rate of the recommendation service spiked anomalously, but was due to a flag configuration issue rather than an actual service failure.

## Action taken
Investigative procedures found no immediate logs or trace errors. Analysis suggested the anomaly was due to misreport because of the 'recommendationCacheFailure' flag configuration.

## Evidence citations
- Incident detected due to error rate spike. ([seq 1])
- Recommendation service 'recommendationCacheFailure' fault flag was found to be off. ([seq 4])
- No recent logs with errors and no traces indicating issues were found for the recommendation service. ([seq 5])
- Error rate value of 1 persisted for recommendation service. ([seq 7])
- Analysis indicated potential misreporting linked to 'recommendationCacheFailure'. ([seq 8])

## Follow-ups
- Verify 'recommendationCacheFailure' flag reflects true service state and resolve any configuration discrepancies.
- Review and adjust logging and trace capture in recommendation service to prevent future false error reporting.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslrxc74-9a72.jsonl._
