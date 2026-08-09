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

// /list's per-flag `defaultVariant` is exactly that — the static config default, never the live
// toggled state. Confirmed live 2026-08-09: toggled paymentUnreachable on, /list kept reporting
// "off" for the full duration of a fault run — meaning list_flags's "current on/off state" claim
// was silently wrong, and RCA runs concluded "flags are off" while the fault was actually on.
// /status/<flag> DOES track the live toggle (its `defaultVariant` field updates immediately on
// toggle, confirmed by round-tripping on→status→off→status above) — just not in bulk. So: use
// /list only for the flag names/descriptions, then fetch live state per-flag from /status.
async function listFlags() {
  const res = await fetch(`${FLAGD_CONTROL_URL}/list`);
  if (!res.ok) throw new Error(`flagd /list failed: ${res.status} ${await res.text()}`);
  const flags = await res.json();
  return Promise.all(
    flags.map(async (f) => {
      try {
        const statusRes = await fetch(`${FLAGD_CONTROL_URL}/status/${encodeURIComponent(f.name)}`);
        if (!statusRes.ok) throw new Error(`status ${statusRes.status}`);
        const status = await statusRes.json();
        return { name: f.name, description: f.description, state: status.defaultVariant };
      } catch (err) {
        // Don't fabricate a state if the live check fails — surface it as unknown rather than
        // silently falling back to the stale /list default, which is the exact bug this fixes.
        return { name: f.name, description: f.description, state: "unknown", error: err.message };
      }
    })
  );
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
