# Postmortem: inc-mslyf5q6-405a (draft)

This is a preliminary stub attached to the remediation PR. A full postmortem citing every
trace event is generated automatically once this incident resolves — see postmortem.js.

**Headline:** Drop in traffic volume for Email service without internal errors
**Root cause (current hypothesis):** The Email service exhibits a complete drop to zero in traffic volume, with no correlated errors or internal anomalies in logs or traces, indicating a systemic issue external to Email such as network or service discovery issues.
