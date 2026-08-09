# Postmortem: Traffic Volume Anomaly on Frontend Service

**Incident:** inc-mslhtd99-4f09 · **Service:** frontend · **Detection→Resolution:** 30s

## Timeline
- [seq 1] The incident was detected due to a traffic volume anomaly where the volume dropped to zero, far below the baseline.
- [seq 2] Incident status changed from open to investigating.
- [seq 3] Recovery check indicated status is still bad; current value unavailable.
- [seq 4] Logs were queried for errors in the last 10 minutes but returned no results.
- [seq 5] Trace search on the frontend service produced several traces related to a load-generator but no critical information.
- [seq 6] Feature flags checked; 'loadGeneratorTraffic' was on, indicating active synthetic traffic from the load generator.
- [seq 8] First recovery check status marked as clean with a current traffic value of approximately 13.27.
- [seq 9] Second recovery check affirmed status as clean.
- [seq 10] Incident investigation concluded and status changed to resolved.

## Root cause
There is insufficient evidence to determine a precise root cause, but the presence of synthetic traffic may have artificially deflated apparent traffic volumes.

## Impact
The frontend service experienced a drop in traffic to zero, which deviated significantly from expected baseline levels, prompting investigation.

## Action taken
The issue was monitored and investigated by querying logs, checking traces, and validating feature flag states. The service eventually recovered on its own.

## Evidence citations
- Detected traffic anomaly with volume at zero. ([seq 1])
- Logs query returned no errors indicating log silence. ([seq 4])
- Feature flags showed 'loadGeneratorTraffic' was on, which may affect apparent traffic patterns. ([seq 6])
- Recovery status affirmations indicated return to normalcy. ([seq 8])
- Status change to resolved concluded the incident. ([seq 10])

## Follow-ups
- Investigate potential impacts of synthetic traffic on monitoring metrics.
- Consider adjusting alert thresholds or baselines to accommodate synthetic traffic variations.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhtd99-4f09.jsonl._
