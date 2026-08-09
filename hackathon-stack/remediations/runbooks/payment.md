# Runbook: payment

## Occurrence 2026-08-09T15:04:52.449Z — inc-mslxoi0k-70a4

**Root cause:** The payment service is experiencing an elevated error rate, likely due to unlogged transient issues or network communication problems.
**Confidence:** medium
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0.08549712757188055, baseline 0.017103042453038914 ± 0.03420018355747614 (z=1.9998163168890577)

**Evidence:**
- [metric] High error rate detected in payment service — `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` → 0.08789754049038173
- [log] No logs indicate errors in payment service in last 10 minutes — `{service_name="payment"} |= "error"` → None
- [trace] No trace evidence of errors or issues — `service.name=payment error=true` → None

**Recommended action taken as code fix:**
- Enhance logging in payment service to cover unlaogged errors or transient issues.

