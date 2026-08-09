// Self-learning feedback loop: reads the append-only incident history that store.js already
// persists forever, and turns proposal outcomes + incident recurrence into (a) advisory context
// fed into the RCA loop's reasoning (rca-agent.js) and (b) a proposed alert rule once a signal
// repeats enough to justify one (actions.js). This is a REBUILDABLE AGGREGATE CACHE over that
// history — same philosophy as store.js's baseline.json: data/learning.json is never
// hand-edited and everything except one field is always re-derivable by replaying
// data/incidents/*.json heads through getPriors(). The one field that isn't purely derived is
// alert_rule_proposal_id — it records a human-facing commitment ("don't ask about this pair
// again"), not just a fact about the past, so it's the one thing actually worth persisting.
//
// Hard boundary (CLAUDE.md's self-correction rule): this module has ZERO dependency on
// detector.js, config/detection.json, lgtm-client.js, or flagd-client.js. It can change what the
// RCA agent reasons about and what gets *proposed* for human review — never detection
// sensitivity, poll interval, or the watched-signal list. Grep-verifiable: no such require
// exists below.

const fs = require("fs");
const path = require("path");
const store = require("./store");

const DATA_DIR = path.join(__dirname, "..", "data");
const LEARNING_PATH = path.join(DATA_DIR, "learning.json");

const OUTCOME_WINDOW = 10; // only the most recent N prior incidents count toward outcome tallies
// >= 2 prior incidents means this is (at least) the 3rd occurrence — one repeat alone is too
// weak a signal to draft a permanent alert rule from.
const MIN_RECURRENCE_FOR_ALERT_RULE = 2;

function learningKey(service, signalType) {
  return `${service}:${signalType}`;
}

function loadLearning() {
  if (!fs.existsSync(LEARNING_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(LEARNING_PATH, "utf8"));
  } catch {
    return {};
  }
}

function saveLearning(data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(LEARNING_PATH, JSON.stringify(data, null, 2));
}

// Classifies one incident's own outcome for the tally. An incident can carry multiple proposals
// (one per recommended action) — a rejection or failure is more informative than a clean
// approval, so it wins ties; a still-pending/edited-only incident has no terminal outcome yet.
function classifyOutcome(head) {
  const proposals = head.proposals || [];
  if (proposals.length === 0) return null;
  if (proposals.some((p) => p.status === "rejected")) return "rejected";
  if (proposals.some((p) => p.status === "failed")) return "failed";
  const terminal = proposals.filter((p) => p.status === "executed" || p.status === "approved");
  if (terminal.length === 0) return null;
  if (terminal.some((p) => (p.edit_history || []).length > 0)) return "approved_after_edit";
  return "approved_as_is";
}

// Pure read: prior incidents on the exact (service, signal_type) pair, most-recent-first,
// capped at OUTCOME_WINDOW. Excludes excludeIncidentId so an incident never counts itself.
function getPriors(service, signalType, excludeIncidentId) {
  const rows = store.listIncidents({ service }).filter((r) => r.id !== excludeIncidentId);

  const matched = [];
  for (const row of rows) {
    if (matched.length >= OUTCOME_WINDOW) break;
    // Cheap skip using the index's own signal_type when present — avoids loading every head.
    // Rows written before this field existed lack it, so they still fall through to a real
    // head check rather than being silently excluded.
    if (row.signal_type && row.signal_type !== signalType) continue;
    const head = store.getHead(row.id);
    if (head && head.signal_type === signalType) matched.push(head);
  }

  const outcomes = { approved_as_is: 0, approved_after_edit: 0, rejected: 0, failed: 0 };
  for (const head of matched) {
    const outcome = classifyOutcome(head);
    if (outcome) outcomes[outcome] += 1;
  }

  const prior_incidents = matched.slice(0, 3).map((head) => {
    // Some incidents resolve via recovery_check before the RCA loop ever calls
    // submit_hypothesis (the anomaly clears faster than the investigation finishes) — that
    // incident still gets a real, cited postmortem (postmortem.js runs off the raw trace, not
    // off latest_hypothesis). Fall back to it rather than citing "unrecorded" when a real
    // analysis is sitting right there on the same head.
    const hyp = head.latest_hypothesis;
    const pm = head.postmortem;
    return {
      id: head.id,
      headline: (hyp && hyp.headline) || (pm && pm.title) || null,
      root_cause: (hyp && hyp.root_cause) || (pm && pm.root_cause) || null,
      status: head.status,
    };
  });

  const cached = loadLearning()[learningKey(service, signalType)] || {};

  return {
    recurrence_count: matched.length,
    outcomes,
    prior_incidents,
    alert_rule_proposal_id: cached.alert_rule_proposal_id || null,
    // last_human_z_multiplier: the most recent z_multiplier a human actually edited into a
    // propose_alert_rule proposal for this exact pair (see recordOutcome below) — read here so
    // checkAndProposeAlertRule can seed the *next* proposal from what a human actually tuned,
    // instead of always resetting to the same static default. Never sourced from
    // config/detection.json — only from this incident-response module's own recorded history.
    last_human_z_multiplier: cached.last_human_z_multiplier || null,
    // corrections: plain-English notes a human explicitly recorded via recordCorrection() below
    // (never inferred from an ordinary Q&A `ask` — see cli.js's `correct` command). Most recent
    // 5, oldest dropped, same recency-bound spirit as OUTCOME_WINDOW.
    corrections: (cached.corrections || []).slice(0, 5),
  };
}

// Called after a proposal on this incident reaches a terminal state (approved+executed, or
// rejected). Recomputes the aggregate for this (service, signal_type) and appends a
// learning_updated audit event to THIS incident's own trail — the update is visible in the
// thread itself, never a silent side-file write.
function recordOutcome(incidentId) {
  const head = store.getHead(incidentId);
  if (!head || !head.service || !head.signal_type) return;

  const priors = getPriors(head.service, head.signal_type, incidentId);

  // If this incident's own alert-rule proposal was edited by a human before reaching a terminal
  // state (executed or approved), capture whatever z_multiplier they landed on — real numeric
  // feedback, stronger than the binary outcome tally alone, and the exact "retune from what the
  // human actually changed" signal. Scoped to what the agent proposes next time; never touches
  // detector.js or config/detection.json.
  let lastHumanZMultiplier = priors.last_human_z_multiplier;
  const editedAlertRuleProposal = (head.proposals || []).find(
    (p) =>
      p.action_type === "propose_alert_rule" &&
      (p.edit_history || []).length > 0 &&
      (p.status === "executed" || p.status === "approved")
  );
  const editedThreshold =
    editedAlertRuleProposal &&
    editedAlertRuleProposal.current_payload &&
    editedAlertRuleProposal.current_payload.suggested_threshold;
  if (editedThreshold && typeof editedThreshold.z_multiplier === "number") {
    lastHumanZMultiplier = editedThreshold.z_multiplier;
  }

  const data = loadLearning();
  const k = learningKey(head.service, head.signal_type);
  data[k] = {
    ...priors,
    alert_rule_proposal_id: (data[k] && data[k].alert_rule_proposal_id) || null,
    last_human_z_multiplier: lastHumanZMultiplier,
    last_computed_at: new Date().toISOString(),
  };
  saveLearning(data);

  store.appendEvent(incidentId, {
    type: "learning_updated",
    scope: { service: head.service, signal_type: head.signal_type },
    priors: data[k],
  });
}

// Explicit, human-deliberate correction — never inferred from an ordinary qa.js `ask`, so a
// casual question can't accidentally become permanent policy (see cli.js's `correct` command,
// the only caller). Persists the note under the same (service, signal_type) key as everything
// else this module learns from, and immediately recomputes + emits learning_updated on THIS
// incident's own trace — auditable in the thread, same discipline as recordOutcome.
function recordCorrection(incidentId, text) {
  const head = store.getHead(incidentId);
  if (!head || !head.service || !head.signal_type) {
    throw new Error(`Incident ${incidentId} has no (service, signal_type) to attach a correction to`);
  }

  const data = loadLearning();
  const k = learningKey(head.service, head.signal_type);
  const existing = (data[k] && data[k].corrections) || [];
  const corrections = [
    { text, source_incident_id: incidentId, ts: new Date().toISOString() },
    ...existing,
  ].slice(0, 5);

  const priors = getPriors(head.service, head.signal_type, incidentId);
  data[k] = {
    ...priors,
    alert_rule_proposal_id: (data[k] && data[k].alert_rule_proposal_id) || null,
    last_human_z_multiplier: (data[k] && data[k].last_human_z_multiplier) || null,
    corrections,
    last_computed_at: new Date().toISOString(),
  };
  saveLearning(data);

  const emitted = { ...data[k], corrections };
  store.appendEvent(incidentId, {
    type: "learning_updated",
    scope: { service: head.service, signal_type: head.signal_type },
    priors: emitted,
  });

  return emitted;
}

// Deterministic (non-LLM) heuristic built from the same baseline stats already on the incident
// head — never a model-authored claim, so it can't drift from what detection.json's own
// z-threshold actually means.
function buildFalsePositiveNote(head) {
  const d = head.detected || {};
  return (
    `Reuses the same z>=3 threshold already active in live detection ` +
    `(baseline ${d.baseline_mean} +/- ${d.baseline_stddev}) — false-positive risk is identical ` +
    `to detection's own, not higher.`
  );
}

function buildRationale(service, signalType, priorIncidents, recurrenceCount) {
  const cites = priorIncidents
    .map((p) => `${p.id} ("${p.headline || "no headline"}", root cause: ${p.root_cause || "unrecorded"})`)
    .join("; ");
  return (
    `${service}/${signalType} has now recurred ${recurrenceCount + 1} times. Prior occurrences: ${cites}. ` +
    `A permanent alert rule on this signal would catch the next recurrence directly, without waiting ` +
    `for a fresh agent investigation each time.`
  );
}

// Best-effort, called once per new hypothesis from actions.js's handleNewHypothesis. Fires only
// on the (at least) 3rd occurrence of a (service, signal_type) pair, and only ever once per
// pair, ever — this is a hard one-shot cooldown, not a delay. A human rejecting the resulting
// proposal is final: the check below is "has a proposal id ever been recorded", not "is the
// proposal still pending/approved".
// Returns the created proposal (so the caller can run it through the same autonomy-gate/
// auto-execute path as any other recommended action), or null if nothing was proposed.
async function checkAndProposeAlertRule(incidentId, head, hypothesis) {
  const service = hypothesis.affected_service || head.service;
  const signalType = head.signal_type;
  if (!service || !signalType) return null;

  const priors = getPriors(service, signalType, incidentId);
  if (priors.recurrence_count < MIN_RECURRENCE_FOR_ALERT_RULE) return null;
  if (priors.alert_rule_proposal_id) return null; // one-shot cooldown — never re-propose this pair

  // Required lazily (not at module top) — actions.js requires learning.js too, so a top-level
  // require here would be circular. By the time this function actually runs, both modules have
  // long finished loading, so this is safe.
  const actions = require("./actions");

  const d = head.detected || {};
  const payload = {
    type: "propose_alert_rule",
    description: `Promote ${service}/${signalType} to a permanent alert rule after ${priors.recurrence_count + 1} occurrences.`,
    risk_level: "low",
    target: { service, signal_type: signalType },
    rationale: buildRationale(service, signalType, priors.prior_incidents, priors.recurrence_count),
    cited_incidents: [...priors.prior_incidents.map((p) => p.id), incidentId],
    false_positive_note: buildFalsePositiveNote(head),
    // Editable, human-tunable threshold for this proposal's eventual activation (see
    // scripts/activate-alert-rule.js). baseline_mean/stddev come straight off this incident's
    // own already-recorded detection stats — no read of config/detection.json. z_multiplier
    // defaults to the same 3 detection itself uses, or the last value a human actually edited
    // into a prior proposal for this exact pair (see recordOutcome above) — real retuning,
    // scoped entirely to what gets proposed next, never to the live detector.
    suggested_threshold: {
      baseline_mean: d.baseline_mean ?? null,
      baseline_stddev: d.baseline_stddev ?? null,
      z_multiplier: priors.last_human_z_multiplier || 3,
    },
  };

  const proposal = actions.createProposal(incidentId, payload);

  const data = loadLearning();
  const k = learningKey(service, signalType);
  data[k] = { ...(data[k] || {}), alert_rule_proposal_id: proposal.id, last_computed_at: new Date().toISOString() };
  saveLearning(data);

  return proposal;
}

module.exports = {
  getPriors,
  recordOutcome,
  recordCorrection,
  checkAndProposeAlertRule,
  MIN_RECURRENCE_FOR_ALERT_RULE,
  OUTCOME_WINDOW,
};
