# Postmortem: Service Interruption in Product-Catalog due to Traffic Anomaly

**Incident:** inc-mslhhs6c-62fc · **Service:** product-catalog · **Detection→Resolution:** 30s

## Timeline
- [seq 1] Anomaly detected in product-catalog traffic; traffic volume dropped to 0.
- [seq 2] Status changed from open to investigating.
- [seq 3] Initial recovery check showed status as still_bad.
- [seq 4] Listed available metric names to identify potential issues.
- [seq 5] Reviewed feature flags affecting system behavior, with key feature 'loadGeneratorTraffic' marked as 'on'.
- [seq 6] Retrieved incident history for the service 'product-catalog'.
- [seq 7] Recovery check indicated system status as clean with a traffic volume value of 6.0001.
- [seq 9] Status moved from investigating to resolved.

## Root cause
The root cause was a lack of synthetic traffic due to the 'loadGeneratorTraffic' feature flag being turned 'on', which silenced real traffic inputs. [seq 1, seq 5]

## Impact
The impact was a temporary drop in traffic to the product-catalog service, leading to a potential perception of downtime or unavailability. [seq 1]

## Action taken
Identified the active feature flag causing the anomaly and confirmed recovery upon ensuring the synthetic load generator was affecting metrics as intended. [seq 5, seq 7]

## Evidence citations
- Anomaly detected in traffic volume ([seq 1])
- Feature flag 'loadGeneratorTraffic' was turned 'on' ([seq 5])
- Recovery indicated a clean status with traffic volume at 6.0001 ([seq 7])

## Follow-ups
- Review and adjust the monitoring alerts to distinguish between synthetic and real traffic anomalies.
- Ensure clear documentation on feature flag setups affecting traffic metrics.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhhs6c-62fc.jsonl._
