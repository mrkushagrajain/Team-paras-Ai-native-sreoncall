# Runbook: ad

## Occurrence 2026-08-09T15:49:44.851Z — inc-mslzaa1u-6c92

**Root cause:** The fluctuating error rate without corresponding logs or traces indicates a faulty error rate metrics collection for the 'ad' service rather than actual service errors.
**Confidence:** high
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0.14285714285714285, baseline 0.02857617774114037 ± 0.05714641871064572 (z=1.9997922476061174)

**Evidence:**
- [log] No logs recorded for the errors despite elevated error rate detected. — `{service_name="ad"} |= "error"` → 0 logs
- [trace] No error traces found in the 'ad' service, suggesting lack of real errors or tracing issue. — `service.name=ad error=true` → 0 traces
- [flag] All relevant fault injection flags for 'ad' service are off. — `list_flags` → all relevant ad flags are off
- [metric] Intermittent error rate spikes observed, not sustained. — `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` → Error rate 0.142857 at specific intervals

**Recommended action taken as code fix:**
- Investigate and resolve faulty error rate metrics collection for the 'ad' service to prevent false alarms.

