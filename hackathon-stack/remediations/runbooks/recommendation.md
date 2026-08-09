# Runbook: recommendation

## Occurrence 2026-08-09T10:00:44.073Z — inc-mslmtj6i-bdb6

**Root cause:** The anomaly in the recommendation service suggests a potential oversight in error capturing, resulting in high error rate signals without corresponding logs or traces. This might be due to misconfigured logging or transient conditions that are not logged properly.
**Confidence:** medium
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 1, baseline 0.23473563272572856 ± 0.421169800002288 (z=1.8169972473575127)

**Evidence:**
- [log] No error logs generated for recommendation service despite high error rate signal. — `{service_name="recommendation"} |= "error"` → No entries found.
- [trace] No explicit errors found in recent traces of the recommendation service. — `service.name=recommendation error=true` → Traces show normal operations, no internal errors identified.
- [flag] No active fault injection flags affecting the recommendation service. — `Recommendation flags including "recommendationCacheFailure" are off.` → Flags are inactive.

**Recommended action taken as code fix:**
- Review and enhance error capturing configurations in recommendation service to ensure comprehensive logging.

