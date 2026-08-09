# Postmortem: Incident inc-mslhqsu7-c852 on service frontend

**Incident:** inc-mslhqsu7-c852 · **Service:** frontend · **Detection→Resolution:** 31s

## Timeline
- [seq 1] Incident detected due to traffic volume drop to 0.
- [seq 2] Status changed from open to investigating.
- [seq 4] Checked feature flags and noticed 'loadGeneratorTraffic' was on, indicating synthetic traffic was enabled.
- [seq 5] First recovery check showed clean status and value normalization.
- [seq 6] Second recovery check confirmed system stability.
- [seq 7] Status changed from investigating to resolved.

## Root cause
The incident root cause was likely due to synthetic traffic interference as indicated by the 'loadGeneratorTraffic' feature flag being active, which can lead to baseline calculation issues when measuring normal traffic volume. [seq 4]

## Impact
Traffic volume to the frontend service dropped to 0, which deviated significantly from the baseline mean, potentially causing a temporary loss of legitimate user traffic measurement. [seq 1]

## Action taken
Investigation included reviewing active feature flags, particularly around synthetic traffic, confirming this was likely the interfering factor. [seq 4]

## Evidence citations
- Traffic volume dropped to 0 prompting incident detection. ([seq 1])
- Status moved to investigating after detection. ([seq 2])
- Presence of active 'loadGeneratorTraffic' flag during investigation. ([seq 4])
- Initial recovery check showing system normalization. ([seq 5])
- Final recovery check confirming clean status and stability. ([seq 6])
- Resolution of incident after system stabilization. ([seq 7])

## Follow-ups
- Review synthetic traffic impact on monitoring systems to prevent future baseline miscalculations.
- Consider implementing alerts for when synthetic traffic might cause misleading signal changes.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhqsu7-c852.jsonl._
