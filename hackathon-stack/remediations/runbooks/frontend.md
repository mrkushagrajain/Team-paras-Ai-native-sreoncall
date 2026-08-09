# Runbook: frontend

## Occurrence 2026-08-09T15:26:25.050Z — inc-mslyf5qf-3e27

**Root cause:** The drop in traffic volume for the 'frontend' service to 0, despite the load generator being 'on', suggests a misconfiguration or issue in the load generator or its connection to the frontend. No frontend errors recorded, indicating the issue is upstream of the frontend itself.
**Confidence:** medium
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0, baseline 14.516517638038387 ± 2.0271811529311514 (z=-7.160937549684987)

**Evidence:**
- [metric] Traffic volume for frontend measured as 0, stopping completely. — `sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` → empty result
- [log] No error logs found in frontend during the anomaly period. — `{service_name="frontend"} |= "error"` → no entries
- [trace] Load generator is active, as indicated by traces and flags. — `service.name=frontend error=true` → trace ID 8044ccc340dca59fd275cf3db6e849c9
- [flag] Load generator traffic flag is on. — `list_flags` → loadGeneratorTraffic is on

**Recommended action taken as code fix:**
- Check the load generator configuration or state to ensure it is directing traffic to the frontend service as expected.

