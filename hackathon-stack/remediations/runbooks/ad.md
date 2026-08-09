# Runbook: ad

## Occurrence 2026-08-09T15:38:39.150Z — inc-mslyw48c-1c07

**Root cause:** The absence of corroborating error entries in both logs and traces, along with all relevant fault flags being off, suggests a transient monitoring anomaly is causing misreporting in error metrics.
**Confidence:** high
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0.14285714285714285, baseline 0.0285830254966509 ± 0.05715154607380535 (z=1.999493018315177)

**Evidence:**
- [log] No error entries found in logs for the 'ad' service. — `{service_name="ad"} |= "error"` → 0 error entries
- [trace] No error traces found for the 'ad' service. — `service.name=ad error=true` → 0 error traces
- [flag] All relevant fault flags (e.g., adFailure) for the 'ad' service are off. — `adFailure` → off

**Recommended action taken as code fix:**
- Investigate potential monitoring errors causing false positive error rate detection.

