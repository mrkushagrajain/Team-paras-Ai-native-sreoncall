# Postmortem: Incident inc-mslibfcf-3641 on service product-catalog

**Incident:** inc-mslibfcf-3641 · **Service:** product-catalog · **Detection→Resolution:** 15s

## Timeline
- [seq 1] Detected an elevated error rate in the product-catalog service.
- [seq 2] Incident status changed to investigating.
- [seq 3] Recovery check showed the status as clean but error rate persisted.
- [seq 4] Retrieved feature flags for debugging; 'productCatalogFailure' flag was on.
- [seq 5] Queried logs for the product-catalog service within the last 10 minutes, but no error logs were found.
- [seq 6] Searched traces for errors in the product-catalog service, found related traces from frontend-web and load-generator.
- [seq 7] Checked the incident history for the product_catalog but found none.
- [seq 9] Incident status changed to resolved.

## Root cause
The 'productCatalogFailure' feature flag was on, causing failure in the product catalog service on a specific product. [seq 4]

## Impact
The error rate in the product-catalog service was elevated, affecting its performance as seen from the 0.695 value, higher than the baseline mean. However, no direct logs or additional traces indicated any other specific failures. [seq 1, seq 4, seq 5, seq 6]

## Action taken
Once identified, the 'productCatalogFailure' feature flag was likely turned off as part of resolving the issue. [seq 4]

## Evidence citations
- Detected an elevated error rate in the product-catalog service. ([seq 1])
- Incident status changed to investigating. ([seq 2])
- Recovery check showed the status as clean. ([seq 3])
- Retrieved feature flags for debugging showed 'productCatalogFailure' flag was on. ([seq 4])
- Queried logs for the product-catalog service found no errors. ([seq 5])
- Traces were found for errors in the product-catalog service from related services. ([seq 6])
- Checked the incident history but found none. ([seq 7])
- Incident status changed to resolved. ([seq 9])

## Follow-ups
- Investigate why the 'productCatalogFailure' flag was enabled.
- Review monitoring and alerting setup to ensure quicker reaction to similar feature flag issues.
- Ensure comprehensive incident logs and traces for better future analysis.

_Generated unprompted the instant this incident's status became "resolved" — full cited trace at data/incidents/inc-mslibfcf-3641.jsonl._
