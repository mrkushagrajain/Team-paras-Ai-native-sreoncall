# Postmortem: Inc-MSLSLQLI-C892: Frontend Service Traffic Volume Silence Incident

**Incident:** inc-mslslqli-c892 · **Service:** frontend · **Detection→Resolution:** 25s

## Timeline
- [seq 1] Incident detected with traffic volume dropping to 0.
- [seq 2] Incident status changed from open to investigating.
- [seq 3] Recovery check indicated the status is still bad with current value as null.
- [seq 4] Recovery check indicated the status is clean with current traffic value 0.06666666666666667.
- [seq 5] Another recovery check confirmed clean status with traffic value 0.06666666666666668.
- [seq 6] Incident status changed from investigating to resolved.

## Root cause
The root cause appears to be a sudden and unexplained silence in traffic, as indicated by the detection signal with value 0.

## Impact
The frontend service experienced a total drop in traffic volume to 0, which was detected quickly but not explained by the trace.

## Action taken
The issue was investigated, and multiple recovery checks were performed leading to resolution.

## Evidence citations
- Traffic volume dropped to 0 detected as incident trigger. ([seq 1])
- Status changed from open to investigating. ([seq 2])
- Recovery status bad with null current value. ([seq 3])
- Recovery status changed to clean with value 0.06666666666666667. ([seq 4])
- Recovery status remained clean with value 0.06666666666666668. ([seq 5])
- Status changed from investigating to resolved. ([seq 6])

## Follow-ups
- Investigate the reason behind the sudden silence that caused the traffic drop.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslslqli-c892.jsonl._
