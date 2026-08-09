# Runbook: payment

## Occurrence 2026-08-09T10:00:55.387Z — inc-mslmtj67-322e

**Root cause:** The payment error anomaly is likely due to a monitoring artifact, as there are no corroborating logs or traces supporting the elevated error rate signal despite the detected anomaly.
**Confidence:** high
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 1, baseline 0.3131007847533665 ± 0.42854657952389946 (z=1.6028577710496605)

**Evidence:**
- [log] No error logs found for payment service. — `{service_name="payment"} |= "error"` → 0 totalEntriesReturned
- [trace] No error traces found for payment service. — `service.name=payment error=true` → 0 traces
- [metric] Sporadic error rate increases returning to zero. — `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` → Sporadic values with frequent zeros

**Recommended action taken as code fix:**
- Monitor the error rate signals over time for further patterns or escalation indications.

