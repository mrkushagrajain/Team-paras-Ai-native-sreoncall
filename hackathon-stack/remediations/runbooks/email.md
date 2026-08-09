# Runbook: email

## Occurrence 2026-08-09T15:25:52.340Z — inc-mslyf5q6-405a

**Root cause:** The Email service exhibits a complete drop to zero in traffic volume, with no correlated errors or internal anomalies in logs or traces, indicating a systemic issue external to Email such as network or service discovery issues.
**Confidence:** high
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0, baseline 0.2579210962222492 ± 0.08055349113268717 (z=-3.2018611806334163)

**Evidence:**
- [metric] Traffic volume for the Email service dropped to zero, a significant deviation from the baseline mean. — `sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` → 0
- [log] No error logs found for the Email service during the period of traffic drop. — `{service_name="email"} |= "error"` → No errors
- [trace] No trace errors found for the Email service during the period of traffic drop. — `service.name=email error=true` → No errors
- [flag] The emailMemoryLeak flag is off, indicating no fault injection in Email service itself. — `list_flags` → emailMemoryLeak=off

**Recommended action taken as code fix:**
- Investigate upstream and downstream services for network or configuration issues.

