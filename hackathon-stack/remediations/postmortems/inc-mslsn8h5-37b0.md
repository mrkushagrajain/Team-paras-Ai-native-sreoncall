# Postmortem: inc-mslsn8h5-37b0 (draft)

This is a preliminary stub attached to the remediation PR. A full postmortem citing every
trace event is generated automatically once this incident resolves — see postmortem.js.

**Headline:** Error rate anomaly in recommendation service with no apparent root cause in logs or HTTP errors.
**Root cause (current hypothesis):** The recommendation service is experiencing an anomaly in error rate not tied to HTTP 5xx errors, known fault flags, or identifiable errors in logs and traces.
