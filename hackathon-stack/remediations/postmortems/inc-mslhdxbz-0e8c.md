# Postmortem: inc-mslhdxbz-0e8c (draft)

This is a preliminary stub attached to the remediation PR. A full postmortem citing every
trace event is generated automatically once this incident resolves — see postmortem.js.

**Headline:** The reported traffic anomaly of zero for 'load-generator' was caused by temporary fluctuations in metric reporting.
**Root cause (current hypothesis):** Traffic fluctuations and temporary dips, as seen in the range query, led to intermittent reporting gaps, initially misreported as zero traffic.
