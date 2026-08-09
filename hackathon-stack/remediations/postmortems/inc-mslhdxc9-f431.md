# Postmortem: Incident inc-mslhdxc9-f431 on service telemetry-docs: Traffic Volume Drop to Zero

**Incident:** inc-mslhdxc9-f431 · **Service:** telemetry-docs · **Detection→Resolution:** 30s

## Timeline
- [seq 1] Anomaly detected in telemetry-docs due to traffic volume dropping to 0, signaling a deviation from baseline.
- [seq 2] Incident status updated from open to investigating.
- [seq 3] Recovery check conducted, and the issue persisted as status was still bad.
- [seq 4] Listed feature flags to identify potential configurations impacting service behavior.
- [seq 5] Queried Prometheus metrics revealing a 0 traffic rate for telemetry-docs.
- [seq 7] Checked incident history showing a similar past incident involving synthetic traffic.
- [seq 10] Hypothesis submitted attributing the traffic silence to synthetic traffic configuration issues.
- [seq 12] Code fix proposal executed successfully to resolve the configuration issue.
- [seq 14] Recovery checks show traffic restored to baseline with a current value of 0.2.
- [seq 16] Incident status updated to resolved after successful monitoring.

## Root cause
The root cause of this incident was identified as a synthetic traffic configuration issue, where the 'loadGeneratorTraffic' flag was active but did not correctly target telemetry-docs. Historical data suggested similar previous issues with synthetic traffic scenarios not covering telemetry-docs. [seq 1, seq 5, seq 7, seq 10]

## Impact
The impact was limited to the telemetry-docs service, which experienced a complete drop in traffic volume, potentially affecting its availability and reliability. [seq 1, seq 5]

## Action taken
A code fix was implemented to adjust the synthetic traffic scenarios, ensuring telemetry-docs was adequately covered, successfully restoring traffic levels. [seq 12]

## Evidence citations
- Traffic volume for telemetry-docs was 0, signaling an anomaly. ([seq 1])
- Configuration of synthetic traffic (loadGeneratorTraffic flag) was on during the incident. ([seq 4])
- Previous similar incident due to synthetic traffic not reaching telemetry-docs. ([seq 7])

## Follow-ups
- Review and improve synthetic traffic scenarios to cover all relevant services consistently.
- Establish monitoring alerts for synthetic traffic effectiveness.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhdxc9-f431.jsonl._
