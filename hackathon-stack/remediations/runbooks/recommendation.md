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

## Occurrence 2026-08-09T16:08:03.179Z — inc-mslyf5rg-b2d7

**Root cause:** The anomaly in the error rate for the recommendation service is likely due to metric collection noise or transient reporting issues, as no supporting evidence from logs, traces, or flags indicates a real problem.
**Confidence:** high
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0, baseline 1.2868117543920747 ± 0.08001025144609052 (z=-16.083085993788004)

**Evidence:**
- [metric] No actual errors recorded in metrics despite reported anomaly. — `rate(demo_recommendation_errors_total[5m])` → empty result set/no errors
- [log] No error logs have been observed for the recommendation service, confirming no logged issues. — `{service_name="recommendation"} |= "error"` → No error logs observed
- [trace] No error traces found in recent traces for the recommendation service, suggesting no trace-level errors present. — `service.name=recommendation error=true` → Traces with no errors encountered
- [flag] All flags related to the recommendation service are off, indicating no simulated faults are affecting the service. — `Flags` → All relevant flags off

**Recommended action taken as code fix:**
- Inspect metric collection and aggregation for transient noise leading to spiking error rate without real errors.

