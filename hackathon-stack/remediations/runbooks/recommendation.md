# Runbook: recommendation

## Occurrence 2026-08-09T12:24:29.443Z — inc-mslrxzc9-cc16

**Root cause:** The observed spike in error rate for the recommendation service does not align with current metric data or log traces. Neither the fault flag configuration nor recent traces/logs support a true error wave, suggesting an anomaly in error reporting or metric capturing systems.
**Confidence:** high
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 1, baseline 0.6865477151644584 ± 0.4629017348579253 (z=0.6771464897009879)

**Evidence:**
- [flag] The 'recommendationCacheFailure' fault flag is off. — `functions.list_flags` → off
- [metric] Query of current error rate shows a value of ~0.0167, far from the anomaly value of 1. — `sum by (service_name) (rate(traces_span_metrics_calls_total{service_name="recommendation", status_code="STATUS_CODE_ERROR"}[2m]))` → 0.016666666666666666
- [trace] No error traces found in the recent search. — `service.name=recommendation error=true` → None found
- [log] No error logs found in the recent search. — `{service_name="recommendation"} |= "error"` → None found
- [history] Historical incidents indicate similar past issues without logs, pointing to error capturing issues. — `functions.get_incident_history` → Several cases resolved by addressing logging or metric capturing issues

**Recommended action taken as code fix:**
- Investigate logging and metric systems for the recommendation service to ensure accurate error reporting and capture.

## Occurrence 2026-08-09T13:04:51.778Z — inc-mslteabb-725c

**Root cause:** The error rate anomaly for the recommendation service appears to be an observation artifact as there is no supporting evidence from logs, traces, or active fault flag states suggesting a backend issue.
**Confidence:** high
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 1, baseline 0.9342642913952575 ± 0.24742914476859307 (z=0.26567488105017517)

**Evidence:**
- [log] No error logs found for the recommendation service. — `{service_name="recommendation"} |= "error"` → 0 entries
- [trace] No error traces found for the recommendation service. — `service.name=recommendation error=true` → 0 error traces
- [flag] The recommendationCacheFailure fault flag is off. — `recommendationCacheFailure` → off
- [history] Past incidents showed similar patterns without backend issues. — `inc-mslt22gz-dc58 and others` → Various resolved with no backend issue

**Recommended action taken as code fix:**
- Notify the team to be watchful of any further anomalies that do not resolve themselves.

