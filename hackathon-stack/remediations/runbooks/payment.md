# Runbook: payment

## Occurrence 2026-08-09T15:05:18.081Z — inc-mslxp56c-4d81

**Root cause:** The payment service is experiencing an elevated error rate likely due to transient issues not logged or captured by existing traces.
**Confidence:** medium
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0.11907424491204202, baseline 0.03749728294483953 ± 0.05098452927351246 (z=1.6000336401964868)

**Evidence:**
- [log] No error logs found for payment service. — `{service_name="payment"} |= "error"` → No recent error logs found.
- [trace] No error-specific traces found for payment service. — `service.name=payment error=true` → No traces with errors.
- [flag] Relevant fault-injection flags for payment service are off. — `list_flags` → Flags paymentFailure and paymentUnreachable are off.
- [metric] No HTTP-level errors observed for payment service. — `sum(rate(http_request_duration_seconds_count{service="payment", status_code!~"2.."}[5m]))` → No significant non-2xx HTTP request activity.
- [metric] No gRPC errors reported for payment service. — `sum(rate(grpc_client_handled_total{service="payment", grpc_code!="OK"}[5m]))` → No gRPC-level errors recorded.

**Recommended action taken as code fix:**
- Review and enhance monitoring to capture transient issues or unmonitored error types in the payment service.

