# Postmortem: inc-mslyf5qn-c6bf (draft)

This is a preliminary stub attached to the remediation PR. A full postmortem citing every
trace event is generated automatically once this incident resolves — see postmortem.js.

**Headline:** Drop in traffic volume to frontend-proxy likely due to synthetic traffic misconfiguration.
**Root cause (current hypothesis):** External factor related to synthetic traffic setup. Load-generator is on, but traffic not reaching frontend-proxy.
