#!/usr/bin/env node
// Human-run only. This is the ENTIRE activation action for Fix 1 — the compliant version of
// "the agent's learned rules take effect": a person, after reviewing the PR a propose_alert_rule
// proposal opened, runs this by hand to promote it into config/activated-signals.json.
//
// Deliberately standalone: zero require of actions.js, learning.js, rca-agent.js, or detector.js.
// Nothing in any incident-response code path can reach this file or its output — the agent can
// propose a rule, but only a human, running this script from a terminal, can ever activate one.
//
// Usage: node scripts/activate-alert-rule.js <proposal-id> "<activated-by-name>"

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const store = require("../src/store");

const ACTIVATED_SIGNALS_PATH = path.join(__dirname, "..", "config", "activated-signals.json");

function loadActivatedSignals() {
  if (!fs.existsSync(ACTIVATED_SIGNALS_PATH)) return [];
  try {
    const raw = JSON.parse(fs.readFileSync(ACTIVATED_SIGNALS_PATH, "utf8"));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function saveActivatedSignals(list) {
  fs.writeFileSync(ACTIVATED_SIGNALS_PATH, JSON.stringify(list, null, 2) + "\n");
}

// Proposals aren't indexed by id on their own — scan incidents and their folded heads, same way
// a human reading the dashboard would find one. Small dataset, no need for anything fancier.
function findProposalAnywhere(proposalId) {
  for (const row of store.listIncidents()) {
    const head = store.getHead(row.id);
    const proposal = head && (head.proposals || []).find((p) => p.id === proposalId);
    if (proposal) return { incidentId: row.id, head, proposal };
  }
  return null;
}

function main() {
  const [proposalId, activatedBy] = process.argv.slice(2);
  if (!proposalId || !activatedBy) {
    console.error('Usage: node scripts/activate-alert-rule.js <proposal-id> "<activated-by-name>"');
    process.exit(1);
  }

  const found = findProposalAnywhere(proposalId);
  if (!found) {
    console.error(`No proposal ${proposalId} found on any incident.`);
    process.exit(1);
  }
  const { incidentId, head, proposal } = found;

  // Fail loud, don't silently activate the wrong thing.
  if (proposal.action_type !== "propose_alert_rule") {
    console.error(
      `Proposal ${proposalId} is a "${proposal.action_type}" proposal, not "propose_alert_rule" — refusing to activate.`
    );
    process.exit(1);
  }
  if (proposal.status === "rejected") {
    console.error(`Proposal ${proposalId} was rejected — refusing to activate a rejected proposal.`);
    process.exit(1);
  }

  const payload = proposal.current_payload || {};
  const target = payload.target || {};
  const threshold = payload.suggested_threshold || {};

  if (!target.service || !target.signal_type) {
    console.error(`Proposal ${proposalId} has no target.service/target.signal_type — malformed payload.`);
    process.exit(1);
  }
  if (typeof threshold.baseline_mean !== "number" || typeof threshold.baseline_stddev !== "number") {
    console.error(
      `Proposal ${proposalId} has no numeric suggested_threshold.baseline_mean/baseline_stddev — refusing to activate without a real frozen baseline.`
    );
    process.exit(1);
  }

  const activatedSignals = loadActivatedSignals();
  const alreadyActive = activatedSignals.some(
    (e) => e.service === target.service && e.signal_type === target.signal_type
  );
  if (alreadyActive) {
    console.error(`(${target.service}, ${target.signal_type}) is already an activated rule — refusing to duplicate.`);
    process.exit(1);
  }

  const entry = {
    id: "as-" + crypto.randomBytes(4).toString("hex"),
    service: target.service,
    signal_type: target.signal_type,
    baseline_mean: threshold.baseline_mean,
    baseline_stddev: threshold.baseline_stddev,
    z_multiplier: typeof threshold.z_multiplier === "number" ? threshold.z_multiplier : 3,
    source_incident_ids: payload.cited_incidents || [incidentId],
    source_proposal_id: proposal.id,
    // Copied onto the entry so it stays self-documenting without cross-referencing the original
    // proposal — the activated rule's own record of *why* it exists.
    rationale: payload.rationale || null,
    false_positive_note: payload.false_positive_note || null,
    activated_at: new Date().toISOString(),
    activated_by: activatedBy,
  };

  activatedSignals.push(entry);
  saveActivatedSignals(activatedSignals);

  // Visible on the source incident's own thread, not only in the config file — reuses the same
  // learning_updated event shape recordOutcome/recordCorrection already emit, just marked
  // activated: true so the UI/trace reader can tell what happened without new event-type handling.
  store.appendEvent(incidentId, {
    type: "learning_updated",
    scope: { service: entry.service, signal_type: entry.signal_type },
    activated: true,
    activated_signal: entry,
  });

  console.log(`Activated ${entry.id}: ${entry.service}/${entry.signal_type}`);
  console.log(
    `  frozen baseline: mean=${entry.baseline_mean}, stddev=${entry.baseline_stddev}, z_multiplier=${entry.z_multiplier}`
  );
  console.log(`  source proposal: ${entry.source_proposal_id} (incident ${incidentId})`);
  console.log(`  by: ${entry.activated_by} at ${entry.activated_at}`);
  console.log(`detector.js will start evaluating this on its next poll tick.`);
}

main();
