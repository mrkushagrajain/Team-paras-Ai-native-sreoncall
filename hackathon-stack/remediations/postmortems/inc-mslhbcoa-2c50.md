# Postmortem: Load generator outage linked to toggled traffic flag

**Incident:** inc-mslhbcoa-2c50 · **Service:** load-generator · **Detection→Resolution:** 30s

## Timeline
- [seq 1] Traffic volume for service 'load-generator' detected as zero.
- [seq 2] Incident status changed from open to investigating.
- [seq 3] Recovery check shows status as still_bad with current value null.
- [seq 4] Log query returns no error logs for 'load-generator'.
- [seq 5] Trace search indicates normal operations for 'load-generator'.
- [seq 6] Flag status retrieved showing 'loadGeneratorTraffic' set to off.
- [seq 7] Incident history check for related incidents.
- [seq 8] Metric query shows load generator traffic volume significantly lower than baseline.
- [seq 11] Hypothesis: Load generator traffic flag 'off' is causing the outage.
- [seq 13] Flag toggled to 'on'; confirmed execution success.
- [seq 17] Incident resolved after monitoring.

## Root cause
The 'loadGeneratorTraffic' feature flag was set to 'off', which stopped all load-generator traffic, aligning with the detected silence anomaly. [seq 1, seq 6, seq 9]

## Impact
The traffic volume of the 'load-generator' dropped to zero, causing potential disruptions in systems relying on this traffic for functionality. [seq 1, seq 9]

## Action taken
The 'loadGeneratorTraffic' flag was enabled, restarting normal operation and resolving the anomaly. [seq 13]

## Evidence citations
- Traffic volume for load-generator was zero at detection time. ([seq 1])
- 'loadGeneratorTraffic' flag was found turned off, disabling scenario traffic. ([seq 6])
- The metric for load-generator shows lower traffic value than baseline. ([seq 8])
- Toggling 'loadGeneratorTraffic' to 'on' resolved the issue. ([seq 13])

## Follow-ups
- Ensure primary traffic flags are monitored for unintentional changes.
- Review automated processes controlling flag states to prevent unexpected toggling.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhbcoa-2c50.jsonl._
