# Postmortem: Incident inc-mslhvy2p-0564 on Service Frontend-Proxy: Traffic Silence

**Incident:** inc-mslhvy2p-0564 · **Service:** frontend-proxy · **Detection→Resolution:** 15s

## Timeline
- [seq 1] Incident detected due to traffic volume drop to 0 on service frontend-proxy.
- [seq 2] Status changed to investigating.
- [seq 3] First recovery check shows status clean with current traffic value at 15.633.
- [seq 5] Incident status changed from investigating to resolved.

## Root cause
The incident was triggered by a complete drop in traffic volume to service frontend-proxy, resulting in a z-score indication of silence. Specific cause for this silence was not identified in the trace provided.

## Impact
The impact on service frontend-proxy was a temporary cessation of traffic, as detected by a drop to a value of 0, compared to a baseline mean of 15.76. This would have impeded normal service activities reliant on traffic flow.

## Action taken
The recovery checks were able to confirm a clean status after the initial detection of the drop, allowing the incident to be resolved.

## Evidence citations
- Incident detected due to traffic volume drop to 0 on service frontend-proxy. ([seq 1])
- Status changed to investigating. ([seq 2])
- First recovery check shows status clean with current traffic value at 15.633333333333333. ([seq 3])
- Incident status changed from investigating to resolved. ([seq 5])

## Follow-ups
- Investigate the root cause of the traffic silence to prevent recurrence.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhvy2p-0564.jsonl._
