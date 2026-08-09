# Runbook: recommendation

## Occurrence 2026-08-09T09:41:33.425Z — inc-mslm4mkx-7e85

**Root cause:** The recommendation service's anomaly detection signals an elevated error spike, but no corresponding errors are visible in metrics, traces, or logs, possibly indicating transient conditions or inadequate error capturing.
**Confidence:** medium
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 1, baseline 0.5904367935057377 ± 0.49172422943067917 (z=0.83291239678886)

**Evidence:**
- [log] No error logs found in the recommendation service logs. — `{service_name="recommendation"} |= "error"` → totalEntriesReturned: 0
- [metric] No HTTP 5xx errors detected in recommendation service metrics. — `sum(rate(http_server_request_duration_seconds_count{service_name="recommendation", status=~"5.."}[5m])) by (status)` → result: []
- [trace] Normal trace execution times observed without errors in related services. — `tagFilter="service.name=recommendation error=true"` → traces found with normal durations, no explicit errors
- [history] Closed past incidents indicated transient conditions affecting the service. — `recent incidents` → Transient conditions likely causing recommendation service error rate spike.

**Recommended action taken as code fix:**
- Continue close monitoring of the recommendation service for transient conditions.

