# Runbook: recommendation

## Occurrence 2026-08-09T12:43:49.845Z — inc-mslsn8h5-37b0

**Root cause:** The recommendation service is experiencing an anomaly in error rate not tied to HTTP 5xx errors, known fault flags, or identifiable errors in logs and traces.
**Confidence:** medium
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 1, baseline 0.8395124301642027 ± 0.36641408220998617 (z=0.4379950925134595)

**Evidence:**
- [log] No error logs found related to the error rate spike in recommendation service. — `{service_name="recommendation"} |= "error"` → 0 logs
- [flag] The recommendationCacheFailure flag is off. — `list_flags` → recommendationCacheFailure = off
- [trace] No traces indicating errors were found, despite inspecting 1982 traces. — `service.name=recommendation error=true` → 0 traces
- [metric] No HTTP 5xx errors detected in the recommendation service over the past 15 minutes. — `sum(rate(http_requests_total{service_name="recommendation", status=~"5.."}[5m]))` → 0

**Recommended action taken as code fix:**
- Flag further investigation to include application logic beyond standard error monitoring in the recommendation service.

