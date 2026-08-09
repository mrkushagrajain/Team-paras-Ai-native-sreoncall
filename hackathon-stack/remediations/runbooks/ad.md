# Runbook: ad

## Occurrence 2026-08-09T13:06:43.243Z — inc-msltg9k7-1fab

**Root cause:** The 'ad' service is experiencing a total drop in traffic, likely due to external factors affecting incoming requests.
**Confidence:** high
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0.14285714285714285, baseline 0.05143925494514258 ± 0.06857454369408411 (z=1.3331169700497305)

**Evidence:**
- [metric] Observed traffic volume is zero. — `sum(rate(http_requests_total{service_name="ad"}[2m])) by (service_name)` → 0
- [log] No network error logs found in 'ad' service. — `{service_name="ad"} |= "network error"` → 0 network error logs
- [trace] No network error traces found in 'ad' service. — `service.name=ad network_error=true` → 0 network error traces

**Recommended action taken as code fix:**
- Check load balancer or service routing configurations for potential misconfigurations leading to traffic drop.

