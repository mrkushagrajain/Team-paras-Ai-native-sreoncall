# Postmortem: Ad Service Traffic Silence Incident

**Incident:** inc-mslhunjd-8f43 · **Service:** ad · **Detection→Resolution:** 30s

## Timeline
- [seq 1] Detection of incident with traffic volume dropping to 0.
- [seq 2] Incident status was changed from open to investigating.
- [seq 4] Log query executed to find errors related to the ad service.
- [seq 5] Trace search executed for errors related to the ad service.
- [seq 6] Feature flags checked for possible causes.
- [seq 10] Incident status was changed from investigating to resolved.

## Root cause
The root cause of the incident seems to be related to the 'load-generator' service. However, no changes or errors directly linked to the 'ad' service were found except for the mentioned absence of traffic. The active feature flag 'loadGeneratorTraffic' was set to 'on', implying a continuation of synthetic traffic, which might be expected but not sufficient details are present to decisively state why the traffic was zero at detection time. The evidence is insufficient to conclusively identify a more specific root cause.

## Impact
The immediate impact was a complete drop in traffic volume for the ad service, significantly below the baseline of 0.479, for a duration evidenced within a short span before resolution. No specific errors from the ad service logs were identified, showing no direct operational faults but rather absence of activity, potentially hindering service delivery if prolonged.

## Action taken
Investigation was carried out by querying logs and searching for any trace errors. Feature flags were also reviewed to identify any active issues.

## Evidence citations
- Traffic volume dropped to 0, triggering the incident detection. ([seq 1])
- Logs were queried for the ad service with no error found. ([seq 4])
- Traces of the 'ad' service were checked without evident contributing errors but associated with 'load-generator' service. ([seq 5])
- Active feature flag 'loadGeneratorTraffic' was noted which might contribute indirectly given its on state, though it should maintain traffic, not reduce it to zero. ([seq 6])

## Follow-ups
- Investigate the 'load-generator' interaction with ad service in closer detail to prevent silence.
- Ensure proper checks are placed to detect 'load-generator' failures or misconfigurations that might indirectly affect critical services like ad.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhunjd-8f43.jsonl._
