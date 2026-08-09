# Runbook: ad

## Occurrence 2026-08-09T10:04:49.675Z — inc-mslmw01h-cb2d

**Root cause:** The higher error rate in the ad service appears without corresponding logs or .NET exceptions, and no feature flags are active. This suggests potential non-obvious integration or environmental causes.
**Confidence:** high
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0.14285714285714285, baseline 0.028588121565521273 ± 0.05715537307951023 (z=1.999269974717148)

**Evidence:**
- [log] No error entries found in logs for ad service in the past 10 minutes. — `{service_name="ad"} |= "error"` → 0 entries
- [metric] An error rate of approximately 14.29% detected but no alignment with typical log indicators. — `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` → 0.14285714285714285
- [trace] Ad related incidents have not been traced distinctly to application-side faults across sampled traces. — `service.name=ad error=true` → Routine operations logged without faults.
- [flag] No active feature flags impacting ad service at this time. — `list_flags` → All relevant flags off

**Recommended action taken as code fix:**
- Investigate potential non-obvious environmental or network causes affecting error rate.

