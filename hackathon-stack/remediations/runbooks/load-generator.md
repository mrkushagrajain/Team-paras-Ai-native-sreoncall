# Runbook: load-generator

## Occurrence 2026-08-09T07:28:50.858Z — inc-mslhdxbz-0e8c

**Root cause:** Traffic fluctuations and temporary dips, as seen in the range query, led to intermittent reporting gaps, initially misreported as zero traffic.
**Confidence:** high
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0, baseline 1.6398131024368716 ± 0.4786246604144708 (z=-3.4260940525230263)

**Evidence:**
- [metric] Traffic volume for 'load-generator' showed fluctuations rather than an actual drop to zero. — `sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` → Traffic values fluctuated over time, contradicting zero.
- [flag] Metric flags indicated traffic was 'on', supporting non-zero traffic. — `list_flags` → loadGeneratorTraffic=on
- [trace] No errors were present in traces for 'load-generator', supporting non-zero operations. — `service.name=load-generator error=true` → Normal trace activity with no errors.

**Recommended action taken as code fix:**
- Enhance monitoring to capture brief spikes and drops more accurately to avoid false alerts.

