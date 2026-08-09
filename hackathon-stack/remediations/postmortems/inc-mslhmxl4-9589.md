# Postmortem: Traffic Volume Anomaly Due to Disabled Load Generator Traffic

**Incident:** inc-mslhmxl4-9589 · **Service:** load-generator · **Detection→Resolution:** 30s

## Timeline
- [seq 1] Incident detected due to traffic volume drop to 0.
- [seq 2] Incident status changed to investigating.
- [seq 4] Flags reviewed with "loadGeneratorTraffic" found set to "off".
- [seq 8] Hypothesis submitted that traffic flag caused the anomaly.
- [seq 11] Proposal executed to toggle flag back to "on".
- [seq 15] Monitoring confirmed resolution, incident status changed to resolved.

## Root cause
The 'loadGeneratorTraffic' flag was set to 'off', resulting in the cessation of synthetic traffic from the load generator and a corresponding drop in traffic volume to 0. [seq 1, seq 4]

## Impact
The load-generator service experienced a complete stop in traffic due to the flag setting, disrupting the normal operation and testing scenarios relying on synthetic traffic. [seq 1]

## Action taken
The 'loadGeneratorTraffic' flag was toggled back to 'on', restoring traffic. [seq 11]

## Evidence citations
- The traffic volume on the load-generator entity was 0, below baseline mean. ([seq 1])
- The 'loadGeneratorTraffic' flag was set to 'off', ceasing synthetic load. ([seq 4])
- Historical incidents do not indicate prior flag manipulation issues. ([seq 6])
- Flag was toggled back to 'on', and traffic volume restored. ([seq 11])

## Follow-ups
- Investigate flag management processes to prevent inadvertent disablement.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhmxl4-9589.jsonl._
