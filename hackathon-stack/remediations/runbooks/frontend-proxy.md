# Runbook: frontend-proxy

## Occurrence 2026-08-09T15:26:03.224Z — inc-mslyf5qn-c6bf

**Root cause:** External factor related to synthetic traffic setup. Load-generator is on, but traffic not reaching frontend-proxy.
**Confidence:** high
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0, baseline 14.087496127184012 ± 1.5800185505006732 (z=-8.91603210780025)

**Evidence:**
- [log] No recent error logs found for frontend-proxy. — `{service_name="frontend-proxy"} |= "error"` → No logs returned.
- [trace] Found trace related to synthetic load generation indicating synthetic traffic. — `service.name=frontend-proxy error=true` → traceID=8044ccc340dca59fd275cf3db6e849c9
- [flag] Load generator flag is on, indicating enabled synthetic traffic. — `loadGeneratorTraffic` → on
- [metric] No HTTP requests recorded at frontend-proxy endpoints. — `sum(rate(http_request_duration_seconds_count{service="frontend-proxy"}[2m])) by (status_code)` → No requests recorded.

**Recommended action taken as code fix:**
- Verify load generator configuration to ensure traffic is directed to frontend-proxy.

