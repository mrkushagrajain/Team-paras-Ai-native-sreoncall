// Control-plane client for the OTel Demo's fault-injection API (NOT the observability stack —
// deliberately a separate file/module from lgtm-client.js because it's a different system with
// different trust properties: this one can WRITE to the target app, lgtm-client.js never can).
//
// Per docs/04-testing-your-incident-flow.md: the flagd-ui on :4000 does not persist changes in
// this deployment (verified — zero write requests). The real control surface is :4001.
//
// IMPORTANT — how this is used in the pipeline (see detector.js / rca-agent.js):
// listFlags() is READ-ONLY corroboration on an already-open incident, or the recovery-check
// mechanism. It is NEVER the primary detection signal — the detector must notice the anomaly
// via telemetry first. toggleFlag() is only ever called from actions.js after a proposal has
// been approved (or auto-approved under a low-risk autonomy rule) — never called directly by
// the RCA loop, which has no tool that can invoke it.

const FLAGD_CONTROL_URL = process.env.TARGET_APP_FLAGD_CONTROL_URL || "http://10.10.1.141:4001";

async function listFlags() {
  const res = await fetch(`${FLAGD_CONTROL_URL}/list`);
  if (!res.ok) throw new Error(`flagd /list failed: ${res.status} ${await res.text()}`);
  return res.json();
}

async function toggleFlag(flag, state) {
  if (state !== "on" && state !== "off") {
    throw new Error(`toggleFlag: state must be "on" or "off", got "${state}"`);
  }
  const res = await fetch(`${FLAGD_CONTROL_URL}/toggle/${encodeURIComponent(flag)}/${state}`, {
    method: "POST",
  });
  if (!res.ok) throw new Error(`flagd toggle failed: ${res.status} ${await res.text()}`);
  let body = null;
  try {
    body = await res.json();
  } catch {
    // some deployments return no body / non-JSON on toggle — that's fine, status 2xx is the signal
  }
  return { ok: true, flag, state, body };
}

module.exports = { listFlags, toggleFlag };
