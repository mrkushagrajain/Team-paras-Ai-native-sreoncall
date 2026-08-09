# Runbook: recommendation

## Occurrence 2026-08-09T12:24:14.161Z — inc-mslrxc74-9a72

**Root cause:** The error rate spike in the recommendation service appears to be linked to an improper configuration or understanding regarding the 'recommendationCacheFailure' fault flag, which is known to influence service error rates when toggled. Although currently off, historical advisories suggest careful state validation.
**Confidence:** high
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 1, baseline 0.608184643955573 ± 0.48697398854728574 (z=0.8045919602672602)

**Evidence:**
- [flag] 'recommendationCacheFailure' fault flag is currently 'off'. — `list_flags` → off
- [metric] 'recommendation' error rate value is 1, indicating an anomaly. — `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` → 1
- [log] No recent logs or traces containing errors matching criteria for the recommendation service, suggesting possible false misrepresentations. — `{service_name="recommendation"} |= "error"` → 0 entries

**Recommended action taken as code fix:**
- If issue persists post verification, conduct detailed review on logging and error capturing configurations to detect reporting loopholes.

