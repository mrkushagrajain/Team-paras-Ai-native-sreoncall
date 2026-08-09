# Postmortem: Incident inc-mslhbcou-f07d on Telemetry Docs: Traffic Silence Due to Disabled Synthetic Traffic

**Incident:** inc-mslhbcou-f07d · **Service:** telemetry-docs · **Detection→Resolution:** 30s

## Timeline
- [seq 1] Incident detected due to zero traffic on 'telemetry-docs' service.
- [seq 2] Incident status changed from open to investigating.
- [seq 9] Initial investigation indicates no error logs or traces, and synthetics traffic flag was off.
- [seq 13] Action executed to turn 'loadGeneratorTraffic' flag on.
- [seq 14] Status changed from investigating to monitoring.
- [seq 15] Recovery checks showed status clean with normal traffic value.
- [seq 17] Status changed to resolved indicating incident closure.

## Root cause
The root cause of the incident was identified as the 'loadGeneratorTraffic' feature flag being turned off, leading to the absence of synthetic traffic input to the 'telemetry-docs' service. This was initially detected due to zero traffic volume signaling a silence ([seq 1], [seq 9], [seq 11]).

## Impact
The 'telemetry-docs' service experienced a total loss of traffic, although this was synthetic traffic meant for testing purposes. There was no reporting of user-facing impact ([seq 1], [seq 9]).

## Action taken
The primary action taken was to re-enable the 'loadGeneratorTraffic' flag, which restored normal traffic levels to the service ([seq 13]).

## Evidence citations
- Zero traffic detected on 'telemetry-docs'. ([seq 1])
- No error logs found for 'telemetry-docs'. ([seq 6])
- No error traces found for 'telemetry-docs'. ([seq 7])
- 'loadGeneratorTraffic' flag was off. ([seq 5])
- Action executed to turn on 'loadGeneratorTraffic' flag. ([seq 13])
- Status finally changed to resolved with normal traffic. ([seq 17])

## Follow-ups
- Investigate mechanisms to alert on disabled synthetic traffic flags before they lead to detection as incidents.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhbcou-f07d.jsonl._
