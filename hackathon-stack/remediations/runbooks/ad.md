# Runbook: ad

## Occurrence 2026-08-09T09:01:47.064Z — inc-mslkpp1t-1e23

**Root cause:** The error rate in the 'ad' service spiked temporarily and then decreased. It was not caused by any active fault flags or persistent logged errors, indicating a transient anomaly that resolved on its own.
**Confidence:** medium
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0.14285714285714285, baseline 0.028576771440644952 ± 0.05714352613331463 (z=1.9998830864914465)

**Evidence:**
- [metric] The error rate in the 'ad' service was much lower at the time of analysis (0.016666666666666666) compared to the anomaly report (0.14285714285714285). — `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m]))` → 0.016666666666666666
- [log] No error logs were present for the 'ad' service during the investigation. — `{service_name="ad"} |= "error"` → 0 logs
- [flag] All fault-injection flags related to the 'ad' service are off, implying no artificial errors. — `list_flags` → All related flags off
- [trace] Traces from the 'ad' service are correlated with load-generator actions but show no errors. — `service.name=ad error=true` → Traces related to load-generator, no direct errors

**Recommended action taken as code fix:**
- Maintain regular monitoring to ensure this was an isolated incident.

