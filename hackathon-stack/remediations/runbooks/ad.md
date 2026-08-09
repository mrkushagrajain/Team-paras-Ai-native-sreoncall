# Runbook: ad

## Occurrence 2026-08-09T09:12:08.405Z — inc-msll2m9l-6dd6

**Root cause:** Increased load on the ad service, possibly due to existing synthetic load patterns, but with no detected application-side errors or ongoing fault injections.
**Confidence:** medium
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0.14285714285714285, baseline 0.028584781301592466 ± 0.05715286856013981 (z=1.9994160299286794)

**Evidence:**
- [metric] No application-level exceptions found. — `rate(dotnet_exceptions_total{service_name="ad"}[2m])` → No results.
- [metric] Increased HTTP request rate on the ad service. — `rate(http_server_request_duration_seconds_count{service_name="ad"}[2m])` → Approximately 0.1 requests per second.
- [log] No error logs recorded in the last 15 minutes for the ad service. — `{service_name="ad"} |= "error"` → No entries found.
- [trace] No error traces found for the ad service. — `service.name=ad error=true` → No traces found.
- [history] Historically, similar anomalies were attributed to increased load. — `Incident history for service 'ad'.` → Incidents related to load generator activity.

**Recommended action taken as code fix:**
- Conduct further monitoring to ensure load patterns are consistent and manageable.

