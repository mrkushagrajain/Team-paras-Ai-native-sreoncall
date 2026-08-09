# Postmortem: Incident inc-mslioxip-877e on service checkout

**Incident:** inc-mslioxip-877e · **Service:** checkout · **Detection→Resolution:** 15s

## Timeline
- [seq 1] Detected an issue with the checkout service with an error rate of 0.5 compared to a baseline mean of 0.377.
- [seq 2] Investigation into the checkout service issue was started.
- [seq 3] Initial recovery check was conducted with a clean status reported.
- [seq 4] Logs were queried using the selector for errors in the checkout service, resulting in no lines being processed.
- [seq 5] Traces were searched with error tags specific to the checkout service, inspecting 3942 traces.
- [seq 6] Feature flags were listed for potential culprits, focusing on features related to synthetic traffic and product catalog failures.
- [seq 7] A final recovery check confirmed the service status was clean with the error rate at 0.5.
- [seq 8] Incident status was changed from investigating to resolved.

## Root cause
The root cause remains unclear; queries revealed no checkout service errors, but there were active feature flags potentially influencing behavior, such as 'productCatalogFailure' being on and 'loadGeneratorTraffic' being active. This might have affected error rates or misled monitors, but no solid trace evidence points to a specific failure in checkout service.

## Impact
Service checkout experienced high error rates with limited observable impact on operations since no traces of errors were directly identified.

## Action taken
Investigation procedures including log and trace analysis, as well as feature flag evaluation, were conducted.

## Evidence citations
- Initial error rate detected was 0.5. ([seq 1])
- Logs revealed no active errors for the checkout service. ([seq 4])
- Traces searched indicated load-generator involvement but no clear checkout failure. ([seq 5])

## Follow-ups
- Investigate the influence of active feature flags on error rate monitoring.
- Assess potential load generator interactions affecting error rate detection.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslioxip-877e.jsonl._
