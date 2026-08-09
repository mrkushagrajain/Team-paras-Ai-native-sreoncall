# Runbook: ad

## Occurrence 2026-08-09T16:10:20.790Z — inc-msm004vz-b33c

**Root cause:** The 'ad' service's elevated error rate seems tied directly to inefficiencies or issues within the HTTP request processing mechanism that does not generate typical error logs or traces.
**Confidence:** medium
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0.14285714285714285, baseline 0.028583024397552354 ± 0.05715155217436586 (z=1.999492824113459)

**Evidence:**
- [metric] No error status spikes or unusual HTTP request patterns detected, yet error rate remains high. — `sum(rate(http_requests_total{service="ad",status=~"5.."}[2m])) / sum(rate(http_requests_total{service="ad"}[2m]))` → No unusual patterns detected
- [log] No error logs found for 'ad' service in the last 20 minutes. — `{service_name="ad"} |= "error"` → 0 lines returned
- [trace] No error traces found for 'ad' service in recent traces. — `service.name=ad error=true` → 0 traces found
- [flag] All relevant fault flags for 'ad' are currently off. — `Flags listed` → adFailure, adHighCpu, adManualGc all off

**Recommended action taken as code fix:**
- Enhance tracing and logging capabilities to capture more detailed information on HTTP request processing, focusing on potential inefficiencies.

