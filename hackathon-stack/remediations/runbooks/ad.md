# Runbook: ad

## Occurrence 2026-08-09T10:04:34.191Z — inc-mslmwn6t-10d8

**Root cause:** Ad service's increased error rate is likely due to untagged operations possibly causing high 'unset' status returns. No direct error logs, active flags, or trace errors were detected, hinting at potential unseen integration or environmental issues, repeating past incident patterns.
**Confidence:** medium
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0.14285714285714285, baseline 0.05144192582384559 ± 0.0685753221924448 (z=1.3330628877944786)

**Evidence:**
- [metric] The error rate increase has much higher UNSET status operations without explicit error (0.1 for STATUS_CODE_UNSET). — `sum by (status_code) (rate(traces_span_metrics_calls_total{service_name="ad"}[5m]))` → 0.004166666666666667 error rate for STATUS_CODE_ERROR
- [log] No error messages were found in logs for the ad service. — `{service_name="ad"} |= "error"` → 0 logs found
- [trace] Recent traces showed short operations with no error tags. — `service.name=ad error=true` → 5 traces with no errors found
- [flag] All feature flags relevant to the ad service are off. — `list_flags` → Flags like adFailure and adHighCpu are off
- [history] Incident history shows similar undetected causes for past ad service error rate signals. — `serviceName=ad` → Multiple incidents without clear root causes

**Recommended action taken as code fix:**
- Investigate broader system interactions or resource allocations potentially affecting the ad service indirectly.

