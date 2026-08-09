#!/usr/bin/env node
// Human-run only. This is the ENTIRE activation action for both propose_alert_rule (Fix 1) and
// propose_signal_type proposals — the compliant version of "the agent's learned rules take
// effect": a person, after reviewing the PR one of these proposals opened, runs this by hand to
// promote it into config/activated-signals.json.
//
// Deliberately standalone: zero require of actions.js, learning.js, or rca-agent.js. Nothing in
// any incident-response code path can reach this file or its output — the agent can propose a
// rule or a new signal type, but only a human, running this script from a terminal, can ever
// activate one. (It does require detector.js — read-only, purely to check a proposed signal_type
// against the built-in SIGNALS keys before writing; detector.js has no incident-response logic
// of its own to leak through that read.)
//
// Usage: node scripts/activate-alert-rule.js <proposal-id> "<activated-by-name>"

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const store = require("../src/store");
const { SIGNALS } = require("../src/detector");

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

function activateAlertRule(incidentId, proposal, activatedBy) {
  const payload = proposal.current_payload || {};
  const target = payload.target || {};
  const threshold = payload.suggested_threshold || {};

  if (!target.service || !target.signal_type) {
    console.error(`Proposal ${proposal.id} has no target.service/target.signal_type — malformed payload.`);
    process.exit(1);
  }
  if (typeof threshold.baseline_mean !== "number" || typeof threshold.baseline_stddev !== "number") {
    console.error(
      `Proposal ${proposal.id} has no numeric suggested_threshold.baseline_mean/baseline_stddev — refusing to activate without a real frozen baseline.`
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

// Parallel to activateAlertRule, but for a propose_signal_type proposal — a metric the agent
// noticed mid-investigation that was never one of detector.js's built-in SIGNALS families.
// Deliberately writes NO baseline_mean/baseline_stddev/z_multiplier: that absence is exactly
// what tells detector.js's evaluateActivatedSignal to take the adaptive-EWMA-bootstrap branch
// instead of the frozen-threshold one — there is no prior history to freeze a threshold from.
function activateSignalType(incidentId, head, proposal, activatedBy) {
  const payload = proposal.current_payload || {};

  if (!payload.signal_type || !payload.promql) {
    console.error(`Proposal ${proposal.id} has no signal_type/promql — malformed payload.`);
    process.exit(1);
  }
  if (!["service_name", "container_name"].includes(payload.entity_label)) {
    console.error(`Proposal ${proposal.id} has an invalid entity_label "${payload.entity_label}" — must be service_name or container_name.`);
    process.exit(1);
  }
  if (!["rise", "drop"].includes(payload.direction)) {
    console.error(`Proposal ${proposal.id} has an invalid direction "${payload.direction}" — must be rise or drop.`);
    process.exit(1);
  }
  if (!head || !head.service) {
    console.error(`Could not resolve the source incident's service for proposal ${proposal.id} — refusing to activate.`);
    process.exit(1);
  }
  if (SIGNALS[payload.signal_type]) {
    console.error(`signal_type "${payload.signal_type}" collides with a built-in SIGNALS key — refusing to activate.`);
    process.exit(1);
  }

  const activatedSignals = loadActivatedSignals();
  const alreadyActive = activatedSignals.some(
    (e) => e.service === head.service && e.signal_type === payload.signal_type
  );
  if (alreadyActive) {
    console.error(`(${head.service}, ${payload.signal_type}) is already an activated signal — refusing to duplicate.`);
    process.exit(1);
  }

  const entry = {
    id: "as-" + crypto.randomBytes(4).toString("hex"),
    service: head.service,
    signal_type: payload.signal_type,
    entity_label: payload.entity_label,
    promql: payload.promql,
    direction: payload.direction,
    // No baseline_mean/baseline_stddev/z_multiplier on purpose — see the function comment above.
    source_incident_ids: [incidentId],
    source_proposal_id: proposal.id,
    rationale: payload.rationale || null,
    activated_at: new Date().toISOString(),
    activated_by: activatedBy,
  };

  activatedSignals.push(entry);
  saveActivatedSignals(activatedSignals);

  store.appendEvent(incidentId, {
    type: "learning_updated",
    scope: { service: entry.service, signal_type: entry.signal_type },
    activated: true,
    activated_signal: entry,
  });

  console.log(`Activated ${entry.id}: ${entry.service}/${entry.signal_type} (new signal type)`);
  console.log(`  ${entry.direction} on ${entry.entity_label} via: ${entry.promql}`);
  console.log(`  no frozen baseline yet — detector.js will bootstrap one adaptively over the next several poll ticks.`);
  console.log(`  source proposal: ${entry.source_proposal_id} (incident ${incidentId})`);
  console.log(`  by: ${entry.activated_by} at ${entry.activated_at}`);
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

  if (proposal.status === "rejected") {
    console.error(`Proposal ${proposalId} was rejected — refusing to activate a rejected proposal.`);
    process.exit(1);
  }

  // Fail loud, don't silently activate the wrong thing.
  if (proposal.action_type === "propose_alert_rule") {
    activateAlertRule(incidentId, proposal, activatedBy);
  } else if (proposal.action_type === "propose_signal_type") {
    activateSignalType(incidentId, head, proposal, activatedBy);
  } else {
    console.error(
      `Proposal ${proposalId} is a "${proposal.action_type}" proposal — this script only activates ` +
        `"propose_alert_rule" or "propose_signal_type" proposals.`
    );
    process.exit(1);
  }
}

main();
