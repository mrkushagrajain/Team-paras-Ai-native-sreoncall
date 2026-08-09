# Postmortem: Traffic Volume Outage on AD Service

**Incident:** inc-mslhtd8a-2dbb · **Service:** ad · **Detection→Resolution:** 30s

## Timeline
- [seq 1] Incident detected due to zero traffic volume on the AD service.
- [seq 2] Incident status changed from open to investigating.
- [seq 3] Initial recovery check indicated the issue was still present.
- [seq 5] Recovery check indicated status as clean with current value at 0.4.
- [seq 7] Incident status changed from investigating to resolved.

## Root cause
The root cause of the incident was a detected silence in traffic volume (signal=traffic_volume value=0).

## Impact
The impact of this incident was on the AD service, as the traffic volume dropped to zero.

## Action taken
Monitoring tools were checked for metrics that could explain the lack of traffic.

## Evidence citations
- Incident detected due to zero traffic volume on the AD service. ([seq 1])
- Incident status changed from open to investigating. ([seq 2])
- Initial recovery check indicated the issue was still present. ([seq 3])
- Recovery check indicated status as clean with current value at 0.4. ([seq 5])
- Incident status changed from investigating to resolved. ([seq 7])
- Detection that traffic volume was zero was due to a silence detected in monitoring. ([seq 1])

## Follow-ups
- Investigate the cause of the silence leading to zero traffic volume in the AD service.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhtd8a-2dbb.jsonl._
