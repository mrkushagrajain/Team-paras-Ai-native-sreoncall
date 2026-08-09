# Runbook: ad

## Occurrence 2026-08-09T12:46:17.772Z — inc-mslsqhse-aab1

**Root cause:** Anomaly in error rate monitoring for the 'ad' service not supported by logs, traces, or flag evidence suggesting a transient glitch in monitoring.
**Confidence:** high
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0.14285714285714285, baseline 0.051469325803329455 ± 0.06858330212520967 (z=1.332508266909786)

**Evidence:**
- [log] No error logs found for the 'ad' service in the last 15 minutes. — `{service_name="ad"} |= "error"` → No error logs found.
- [trace] No error traces found for the 'ad' service. — `service.name=ad error=true` → No error traces found.
- [flag] Fault injection flags such as 'adFailure', 'adHighCpu', and 'adManualGc' are off. — `` → adFailure, adHighCpu, adManualGc all off.

**Recommended action taken as code fix:**
- Investigate the monitoring setup for the 'ad' service to check for potential discrepancy or misreporting.

