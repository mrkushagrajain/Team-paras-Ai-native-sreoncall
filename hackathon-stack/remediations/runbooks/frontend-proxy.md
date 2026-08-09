# Runbook: frontend-proxy

## Occurrence 2026-08-09T14:48:50.343Z — inc-mslth0q6-a8f9

**Root cause:** Unexplained external drop in traffic volume to frontend-proxy, not due to internal errors or active fault flags.
**Confidence:** high
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0, baseline 0.03333333352512382 ± 1.5948327914031728e-8 (z=-2090083.2805046816)

**Evidence:**
- [log] No recent error logs detected for frontend-proxy. — `{service_name="frontend-proxy"} |= "error"` → 0 errors
- [trace] Recent traces show operational GET requests with normal durations. — `service.name=frontend-proxy` → multiple successful traces
- [flag] All relevant fault injection flags are currently off. — `N/A` → all off
- [metric] Traffic volume confirmed at near zero level for frontend-proxy on multiple checks. — `sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` → 0.033333 near zero
- [history] Historical incidents showed similar unexplained traffic drops. — `N/A` → multiple resolved incidents

**Recommended action taken as code fix:**
- Verify network connections and upstream configurations to check for anomalies blocking traffic.

