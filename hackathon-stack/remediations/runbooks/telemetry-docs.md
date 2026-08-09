# Runbook: telemetry-docs

## Occurrence 2026-08-09T07:28:35.773Z — inc-mslhdxc9-f431

**Root cause:** The current traffic volume for 'telemetry-docs' is 0 likely due to synthetic traffic configuration. The 'loadGeneratorTraffic' flag is on, but similar issues in the past were related to synthetic traffic scenarios not covering 'telemetry-docs'.
**Confidence:** high
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0, baseline 0.19988633274504802 ± 0.00137169019984524 (z=-145.72265134474247)

**Evidence:**
- [metric] Traffic volume for 'telemetry-docs' is indeed 0. — `sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` → 0
- [flag] The 'loadGeneratorTraffic' flag is currently on, indicating synthetic traffic is active. — `loadGeneratorTraffic` → on
- [history] A recent incident was resolved where traffic silence was due to disabled synthetic traffic scenarios. — `` → Resolved incident related to traffic silence in 'telemetry-docs'.

**Recommended action taken as code fix:**
- Ensure synthetic traffic scenarios include 'telemetry-docs'.

