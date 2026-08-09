# Runbook: payment

## Occurrence 2026-08-09T07:50:52.272Z — inc-msli6jq7-aea8

**Root cause:** The payment service is experiencing an uptick in error rate that does not correspond with any active fault flags or clear errors in logs/traces. The recent issue with a similar unresolved incident suggests a non-obvious transient problem or integration issue.
**Confidence:** medium
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 1, baseline 0.20009446521635005 ± 0.40006970232056377 (z=1.999415427221504)

**Evidence:**
- [metric] The current error rate is elevated at 0.010797777777777778 without corresponding active flags. — `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m]))` → 0.010797777777777778
- [flag] All relevant fault injection flags are off. — `list_flags` → paymentFailure: off, paymentUnreachable: off
- [log] No error logs or error traces have been recently recorded for the payment service. — `{service_name="payment"} |= "error"` → 0 recent entries
- [history] An unresolved incident exists related to payment from a similar timeline. — `get_incident_history` → 1 unresolved recent incident

**Recommended action taken as code fix:**
- Monitor the payment service for further incidents or signs of persistent issues giving room to collect more data.

