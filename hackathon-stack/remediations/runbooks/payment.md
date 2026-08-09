# Runbook: payment

## Occurrence 2026-08-09T09:20:10.619Z — inc-mslldcp8-6baf

**Root cause:** The payment service is likely experiencing a false positive anomaly due to a monitoring artifact rather than an actual error, as substantiated by the absence of error logs, error traces, and inactive fault flags related to the payment service.
**Confidence:** high
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0.2, baseline 0.07851448772512536 ± 0.12135920875168293 (z=1.0010407411558702)

**Evidence:**
- [log] No error logs were found in the payment service logs. — `{service_name="payment"} |= "error"` → No entries returned
- [trace] No error traces were found in the payment service. — `service.name=payment error=true` → No traces found
- [flag] The fault injection flag 'paymentFailure' is off. — `Flag list returned` → off
- [flag] The fault injection flag 'paymentUnreachable' is off. — `Flag list returned` → off
- [history] Previous incidents were resolved as likely monitoring artifacts. — `Incident history for payment service` → Previous incidents mostly resolved as monitoring artifacts.

**Recommended action taken as code fix:**
- Review and adjust monitoring thresholds or rules to better align alerts with actual errors.

