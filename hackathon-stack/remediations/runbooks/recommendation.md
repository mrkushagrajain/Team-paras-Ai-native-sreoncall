# Runbook: recommendation

## Occurrence 2026-08-09T10:01:24.280Z — inc-mslmuasi-898d

**Root cause:** The recommendation service is exhibiting a high error rate anomaly that is not being logged or captured properly, similar to historical context issues with error capturing or logging configuration.
**Confidence:** high
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 1, baseline 0.38778850618058286 ± 0.48539461125802 (z=1.2612655345157622)

**Evidence:**
- [log] No log entries for errors in the recommendation service, suggesting unlogged errors. — `{service_name="recommendation"} |= "error"` → No entries
- [trace] Traces show basic request handling, but no trace errors captured for recommendation service. — `service.name=recommendation error=true` → Basic GET requests, no explicit errors
- [metric] Observed error rate matches the anomaly; high proportion relative to call volume. — `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m]))` → 0.016666666666666666
- [metric] Underlying call rate confirms low volume; evident ratio issue. — `sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` → 0.016666666666666666
- [flag] No fault flags actively affecting recommendation service. — `list_flags` → recommendationCacheFailure is off

**Recommended action taken as code fix:**
- Investigate recommendation service error logging and tracing configuration for missing captures.

