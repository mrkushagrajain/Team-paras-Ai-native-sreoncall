# Runbook: ad

## Occurrence 2026-08-09T12:26:15.624Z — inc-msls0nwd-9499

**Root cause:** The increased error rate in the 'ad' service lacks direct evidence from logs, traces, or feature flags. Historical analysis suggests these are transient errors or external factors, as seen in previous incidents.
**Confidence:** medium
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0.14285714285714285, baseline 0.05142865026309337 ± 0.06857145156478163 (z=1.3333317365707809)

**Evidence:**
- [flag] No feature flags affecting the 'ad' service are active. — `list_flags` → All related flags are off.
- [log] No error logs found for the 'ad' service in the last 15 minutes. — `{service_name="ad"} |= "error"` → No logs found.
- [trace] No error traces for the 'ad' service in the last 5 traces scanned. — `service.name=ad error=true` → No traces found.
- [metric] Current error rate is low but non-zero, based on metrics showing recent values. — `sum by (error) (rate(traces_span_metrics_calls_total{service_name="ad",status_code="STATUS_CODE_ERROR"}[2m]))` → 0.0167
- [history] Past incidents suggest similar patterns where no direct indicators were found. — `get_incident_history` → Multiple resolved incidents with similar absence of direct indicators.

**Recommended action taken as code fix:**
- Increase logging and monitoring temporarily to gather more evidence if these errors persist.

