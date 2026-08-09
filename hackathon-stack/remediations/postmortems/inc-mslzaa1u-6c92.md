# Postmortem: inc-mslzaa1u-6c92 (draft)

This is a preliminary stub attached to the remediation PR. A full postmortem citing every
trace event is generated automatically once this incident resolves — see postmortem.js.

**Headline:** Intermittent elevated error rate in 'ad' service likely due to faulty metrics collection.
**Root cause (current hypothesis):** The fluctuating error rate without corresponding logs or traces indicates a faulty error rate metrics collection for the 'ad' service rather than actual service errors.
