# Runbook: payment

## Occurrence 2026-08-09T10:01:18.911Z — inc-mslmuas6-e96a

**Root cause:** The error rate anomaly detected in the payment service appears to be a monitoring artifact. No corroborating logs, traces, or fault flags indicate an actual service issue.
**Confidence:** high
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 1, baseline 0.4504806278026932 ± 0.47160854716845163 (z=1.16520231767773)

**Evidence:**
- [metric] The error rate according to metric is much lower than the alerting value. — `sum by (service_name) (rate(traces_span_metrics_calls_total{service_name="payment",status_code="STATUS_CODE_ERROR"}[2m]))` → 0.016666666666666666
- [log] No error logs found for the payment service. — `{service_name="payment"} |= "error"` → empty
- [trace] No error traces found for the payment service. — `service.name=payment error=true` → empty
- [flag] Relevant fault flags for payment service are turned off. — `list_flags` → paymentFailure=off, paymentUnreachable=off
- [history] Past incidents with similar error rate anomalies identified as monitoring artifacts. — `get_incident_history` → Detected error rate spike in payment service is a monitoring artifact.

**Recommended action taken as code fix:**
- Investigate potential monitoring anomalies or misconfigurations causing false error rate spikes.

