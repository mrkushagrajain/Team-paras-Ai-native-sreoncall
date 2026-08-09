# Runbook: payment

## Occurrence 2026-08-09T06:50:22.513Z — inc-mslg0ith-7fa1

**Root cause:** The payment service error does not appear to be linked to any toggled fault flags, and there are no logs or traces indicating internal service errors. The issue is potentially linked to upstream or network connectivity issues affecting the service.
**Confidence:** medium
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0.2, baseline 0.07200934740681064 ± 0.0959990750335657 (z=1.3332488104540376)

**Evidence:**
- [log] No error logs found for the payment service in the last 15 minutes. — `{service_name="payment"} |= "error"` → 0 logs found
- [trace] No recent error traces found for the payment service. — `service.name=payment error=true` → 0 traces found
- [history] Payment service error rates are inconsistent with logs and traces, suggesting non-internal issues. — `` → Similar past incidents with network issues other than service errors

**Recommended action taken as code fix:**
- Enhance logging and tracing to capture more detail in case of similar issues.

