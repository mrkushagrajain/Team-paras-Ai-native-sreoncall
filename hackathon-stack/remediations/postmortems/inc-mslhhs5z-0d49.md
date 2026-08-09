# Postmortem: Incident inc-mslhhs5z-0d49 on service flagd

**Incident:** inc-mslhhs5z-0d49 · **Service:** flagd · **Detection→Resolution:** 30s

## Timeline
- [seq 1] Detection occurred due to traffic volume drop to zero, which was significantly below the baseline.
- [seq 2] Incident status changed to investigating.
- [seq 3] Initial recovery check determined the status was still bad.
- [seq 4] Flags were listed, revealing that the 'loadGeneratorTraffic' flag was still active along with its default variants.
- [seq 5] Metric query executed which showed the current traffic rate of 10.7001, indicating recovery.
- [seq 6] Recovery check confirmed status was clean with a reported value of 10.7001.
- [seq 8] Incident status changed from investigating to resolved.

## Root cause
The incident was triggered by an unexpected drop in traffic volume within the 'flagd' service. The traffic returned to normal after interventions, but specific causal details were not indicated in the trace log.

## Impact
The 'flagd' service experienced a drop in traffic volume to zero, causing significant performance concerns until recovery was verified, potentially impacting any operations reliant on this service during the incident span.

## Action taken
Investigation and metric queries were conducted to determine the state and verify recovery, as captured in the trace. The 'loadGeneratorTraffic' flag status was reviewed, although the trace leaves its impact unclear.

## Evidence citations
- Traffic volume dropped significantly below baseline, triggering detection. ([seq 1])
- Flags listed with 'loadGeneratorTraffic' active, possibly related to the issue. ([seq 4])
- Metric query indicates traffic recovery to a normalized state. ([seq 5])
- Final status confirmed as resolved by clean recovery checks. ([seq 6])

## Follow-ups
- Investigate the exact relationship between 'loadGeneratorTraffic' and the detected drop in traffic volume, and clarify operational procedures to prevent recurrence.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhhs5z-0d49.jsonl._
