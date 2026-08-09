# Postmortem: Incident inc-mslhlncb-f87f on service ad

**Incident:** inc-mslhlncb-f87f · **Service:** ad · **Detection→Resolution:** 150s

## Timeline
- [seq 1] Service 'ad' detected a traffic volume of 0, which is significantly lower than the baseline mean of 0.596 with a z-score of -4.54, indicating silence.
- [seq 2] Incident status changed from 'open' to 'investigating'.
- [seq 3] Recovery check determined the status was 'still_bad' with a null current value.
- [seq 4] Tools were employed to list metrics names to aid in the investigation.
- [seq 5] Investigators checked flag statuses for potential issues such as 'adFailure' and 'adHighCpu', but all were off.
- [seq 6] Incident history for the 'ad' service was reviewed, showing previous incidents with similar silence-related issues.
- [seq 7] Subsequent recovery checks indicated 'still_bad', with current values fluctuating until reaching a stable 'clean' state.
- [seq 15] Recovery check status changed to 'clean', current value normalized to 0.3, indicating recovery.
- [seq 17] Incident status changed from 'investigating' to 'resolved', marking the incident as resolved.

## Root cause
The root cause of the incident seems to be related to a sudden drop in traffic to zero, described as 'silence' and identified with a z-score of -4.54 indicating a significant deviation from the baseline mean. Other flag checks showed no active failure injections. [seq 1, seq 5]

## Impact
The impact was a total loss of traffic to the 'ad' service, marked by the traffic volume dropping to zero. [seq 1]

## Action taken
Tools to list metrics and check incident history were employed, alongside repeated recovery checks until traffic normalized. [seq 4, seq 6, seq 15, seq 17]

## Evidence citations
- Service traffic volume dropped to zero leading to incident detection. ([seq 1])
- Flag queries for potential failure injections returned no active issues. ([seq 5])

## Follow-ups
- Investigate underlying causes for traffic drop-offs to zero despite no active flags suggesting system fault injection.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslhlncb-f87f.jsonl._
