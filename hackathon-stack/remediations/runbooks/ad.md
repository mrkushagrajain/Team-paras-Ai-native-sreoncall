# Runbook: ad

## Occurrence 2026-08-09T16:09:53.323Z — inc-msm004vz-b33c

**Root cause:** The elevation in error rate could be the result of brief, non-logged network issues or external API dependencies not captured in current monitoring scope.
**Confidence:** medium
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0.14285714285714285, baseline 0.028583024397552354 ± 0.05715155217436586 (z=1.999492824113459)

**Evidence:**
- [log] No error logs found for 'ad' service in the last 15 minutes. — `{service_name="ad"} |= "error"` → 0 lines returned
- [trace] No error traces found for 'ad' service in recent traces. — `service.name=ad error=true` → 0 traces found
- [flag] All relevant fault flags for 'ad' are currently off. — `Flags listed` → adFailure, adHighCpu, adManualGc all off

**Recommended action taken as code fix:**
- Increase monitoring sensitivity for network and external dependency metrics that might not currently be captured.

