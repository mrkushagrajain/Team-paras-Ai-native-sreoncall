# Postmortem: Discrepancy in telemetry-docs traffic data possibly caused by misreporting or recording issue

**Incident:** inc-mslho7xg-b5e0 · **Service:** telemetry-docs · **Detection→Resolution:** 30s

## Timeline
- [seq 1] Traffic volume for service 'telemetry-docs' detected to be 0, triggering an alert.
- [seq 2] Incident status changed from open to investigating.
- [seq 3] Recovery check indicated status as still bad with current value null.
- [seq 4] Flags listing revealed 'loadGeneratorTraffic' flag was set to 'on'.
- [seq 5] Initial metrics query showed 'telemetry-docs' service having a value of 0.2.
- [seq 6] Entity-specific query for 'telemetry-docs' returned no results.
- [seq 9] Hypothesis submitted due to discrepancy in the reported traffic data for telemetry-docs.
- [seq 10] Proposal created for a code fix to investigate telemetry data collection issues.
- [seq 11] Incident status changed to awaiting_approval.
- [seq 14] Incident resolved after being marked as awaiting_approval.

## Root cause
The discrepancy in the reported traffic for 'telemetry-docs' likely arises from issues in how telemetry data is collected or aggregated, as indicated by an empty result for the entity-specific query despite a non-zero global result. [seq 9]

## Impact
The telemetry-docs service experienced incorrectly reported traffic volume which could affect any dependent systems relying on this data. [seq 1, seq 5]

## Action taken
A hypothesis was submitted that identified potential telemetry data misreporting, and a proposal was created for a code fix to investigate the telemetry data collection issues. [seq 9, seq 10]

## Evidence citations
- Traffic volume for service 'telemetry-docs' detected to be 0. ([seq 1])
- Incident status changed to investigating. ([seq 2])
- Recovery check showed current value as null. ([seq 3])
- 'loadGeneratorTraffic' flag was set to 'on'. ([seq 4])
- Metrics query showed 'telemetry-docs' service had a value of 0.2. ([seq 5])
- Entity-specific query returned no results for 'telemetry-docs'. ([seq 6])
- Hypothesis cited discrepancy due to telemetry data collection issues. ([seq 9])
- Proposal created for code fix. ([seq 10])

## Follow-ups
- Investigate telemetry data collection and aggregation for telemetry-docs to ensure metrics are correctly reported. [seq 10]

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslho7xg-b5e0.jsonl._
