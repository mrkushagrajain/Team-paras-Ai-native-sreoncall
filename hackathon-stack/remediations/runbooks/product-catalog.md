# Runbook: product-catalog

## Occurrence 2026-08-09T08:51:52.700Z — inc-mslkcaam-f744

**Root cause:** Indirect service interactions or dependencies are causing elevated error rates for the product-catalog service, rather than a direct fault or failure within the service. Current fault flags for direct failures are off, and logs show no explicit errors from the service itself, suggesting possible external factors.
**Confidence:** medium
**Detected via:** `sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))` — value 0.5333333333333333, baseline 0.3810381059613381 ± 0.22377904783214522 (z=0.6805607086425295)

**Evidence:**
- [log] No relevant error logs in product-catalog service — `{service_name="product-catalog"} |= "error"` → 0 error logs observed
- [trace] Error traces from external services interacting with the product catalog — `service.name=product-catalog error=true` → Traces from frontend-web and load-generator services
- [flag] productCatalogFailure flag is off — `functions.list_flags` → off
- [history] Recent incidents with product-catalog show a resolved issue related to fault injection — `functions.get_incident_history` → Previously resolved incident linked to fault flag injection

**Recommended action taken as code fix:**
- Evaluate and monitor current load and traffic patterns for potential excess load contributions.

