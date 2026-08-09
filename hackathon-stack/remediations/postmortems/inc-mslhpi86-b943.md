# Postmortem: Incident inc-mslhpi86-b943: Service Shipping Traffic Drop to Zero

**Incident:** inc-mslhpi86-b943 · **Service:** shipping · **Detection→Resolution:** 30s

## Timeline
- [seq 1] Incident detection: shipping service traffic dropped to zero.
- [seq 2] Incident status changed to investigating.
- [seq 3] First recovery check—service status still bad.
- [seq 4] Tool call to list feature flags in effect.
- [seq 5] Tool call to query metric rates across services.
- [seq 6] Recovery check shows shipping service status clean with traffic value at 0.35.
- [seq 8] Incident status changed from investigating to resolved.

## Root cause
The root cause of the incident appears to be related to the 'loadGeneratorTraffic' feature flag being 'on', as inferred from the related traffic metrics across services, which contributed to the abnormal traffic situation detected in the shipping service. This is implied from the list of feature flags [seq 4] and supported by metric output showing activity across services during the incident. However, no direct evidence in the logs explains how these directly caused the zero traffic value.

## Impact
Traffic to the shipping service dropped to zero, leading to potentially significant disruption in service availability or performance for tasks requiring shipping information or processing. This impact is inferred from the detection of the traffic drop [seq 1] and indirectly from the recovery check status [seq 6].

## Action taken
The resolution involved monitoring the recovery status until the service metrics showed clean status with a non-zero traffic value, indicating service restoration. No specific direct corrective action was logged.

## Evidence citations
- shipping service traffic dropped to zero ([seq 1])
- status changed to investigating and later resolved ([seq 2])
- recovery check indicated service status was still bad ([seq 3])
- list of active feature flags during the incident ([seq 4])
- metric query showing service activities ([seq 5])
- service status clean with updated traffic value 0.35 ([seq 6])

## Follow-ups
- Investigate the impact of 'loadGeneratorTraffic' feature flag on service behavior.
- Establish more direct logging to trace feature flag effects.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhpi86-b943.jsonl._
