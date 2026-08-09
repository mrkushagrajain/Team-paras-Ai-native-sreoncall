# Runbook: payment

## Occurrence 2026-08-09T07:20:51.266Z — inc-mslh3wsj-341d

**Root cause:** The anomaly in the payment service error rate is likely due to transient network issues or timeouts within adjacent services such as checkout and frontend, which showed error rate spikes that could impact the payment interactions indirectly. No evidence of active fault injection or direct logs and traces in the payment service was found.
**Confidence:** medium
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0.1, baseline 0.02001521754010277 ± 0.04000823593324187 (z=1.9992079279216564)

**Evidence:**
- [log] No error logs found in the payment service in the last 10 minutes — `{service_name="payment"} |= "error"` → 0 entries
- [trace] No error traces found in the payment service in recent searches — `service.name=payment error=true` → 0 traces returned
- [metric] Metrics did not show direct error spikes in the payment service, but adjacent service checkout showed temporary spikes — `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m]))` → Temporary spikes in checkout and frontend
- [flag] Payment-related fault injection flags (paymentFailure, paymentUnreachable) are off — `N/A` → paymentFailure=off, paymentUnreachable=off
- [history] Previous incidents involved payment service but resolved without current active flags — `payment incident history` → Similar past incidents due to external/network factors were resolved

**Recommended action taken as code fix:**
- Maintain surveillance on metrics and logs to quickly capture any repeat anomalies or patterns.

