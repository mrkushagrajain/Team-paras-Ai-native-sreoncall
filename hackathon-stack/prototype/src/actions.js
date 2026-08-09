// Propose -> edit -> approve -> act. This is Ownership without recklessness: every action the
// agent can take is drafted as a Proposal first (mirroring mcp/tools.ts's propose_* shape), a
// human can edit the actual payload before it runs (the reference platform's binary-only gap —
// McpProposal/AgentApproval have no in-between state — this file exists specifically to fill),
// and approval always executes current_payload, never silently reverting to the original draft.
//
// Two action types:
//   flagd_toggle  — low-risk, reversible, can genuinely auto-execute under auto_low. Real,
//                   unprompted Agency: nobody clicks anything for this one.
//   code_fix_pr   — durable fix as a real PR against the team's own onboarded repo. Opening a
//                   PR is treated as safe to auto-execute (it doesn't merge itself); only
//                   merging ever requires a human.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

const autonomyCfg = require("../config/autonomy.json");
const store = require("./store");
const flagd = require("./flagd-client");
const learning = require("./learning");

const REPO_ROOT = path.join(__dirname, "..", "..");
const RISK_RANK = { low: 0, medium: 1, high: 2, critical: 3 };

function run(cmd, args) {
  execFileSync(cmd, args, { cwd: REPO_ROOT, stdio: "ignore" });
}
function runCapture(cmd, args) {
  return execFileSync(cmd, args, { cwd: REPO_ROOT }).toString();
}
function slugify(s) {
  return String(s || "service").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "service";
}

// Mirrors agent-orchestrator.service.ts's determineAction(autonomy, riskLevel, threshold) shape:
// "observe"/"recommend" never act on their own; "auto_low" only auto-executes genuinely low-risk
// actions strictly below the threshold; "auto_full" auto-executes anything below the threshold.
function determineAction(autonomyMode, riskLevel, threshold) {
  if (autonomyMode === "observe" || autonomyMode === "recommend") return "recommend";
  const riskRank = RISK_RANK[riskLevel] ?? RISK_RANK.high;
  const thresholdRank = RISK_RANK[threshold] ?? RISK_RANK.medium;
  if (autonomyMode === "auto_low") {
    return riskRank === RISK_RANK.low && riskRank < thresholdRank ? "execute" : "recommend";
  }
  if (autonomyMode === "auto_full") {
    return riskRank < thresholdRank ? "execute" : "recommend";
  }
  return "recommend";
}

function createProposal(incidentId, action) {
  const id = "prop-" + crypto.randomBytes(3).toString("hex");
  const riskLevel = action.risk_level || autonomyCfg.action_risk_levels[action.type] || "medium";
  const proposal = {
    id,
    incident_id: incidentId,
    action_type: action.type,
    status: "pending",
    risk_level: riskLevel,
    autonomy_mode: autonomyCfg.default_autonomy,
    approval_threshold: autonomyCfg.approval_threshold,
    original_payload: action,
    current_payload: action,
    edit_history: [],
    approved_by: null,
    executed_result: null,
  };
  store.appendEvent(incidentId, { type: "proposal_created", proposal });
  return proposal;
}

function findProposal(incidentId, proposalId) {
  const head = store.getHead(incidentId);
  const proposal = head && (head.proposals || []).find((p) => p.id === proposalId);
  if (!proposal) throw new Error(`No such proposal ${proposalId} on ${incidentId}`);
  return proposal;
}

function editProposal(incidentId, proposalId, newPayload, note) {
  const proposal = findProposal(incidentId, proposalId);
  const editEntry = {
    ts: new Date().toISOString(),
    editor: "human",
    from: proposal.current_payload,
    to: newPayload,
    note: note || null,
  };
  store.appendEvent(incidentId, {
    type: "proposal_edited",
    proposal_id: proposalId,
    patch: {
      current_payload: newPayload,
      status: "edited",
      edit_history: [...proposal.edit_history, editEntry],
    },
  });
  return findProposal(incidentId, proposalId);
}

function rejectProposal(incidentId, proposalId, note, rejectedBy = "human") {
  store.appendEvent(incidentId, {
    type: "proposal_rejected",
    proposal_id: proposalId,
    patch: { status: "rejected" },
  });
  if (note) {
    store.appendEvent(incidentId, {
      type: "assistant_text",
      turn: -1,
      text: `Proposal ${proposalId} rejected by ${rejectedBy}: ${note}`,
    });
  }
  try {
    learning.recordOutcome(incidentId);
  } catch (err) {
    console.error(`[learning] recordOutcome(${incidentId}) failed after reject:`, err.message);
  }
}

async function executeFlagToggle(payload) {
  const target = payload.target || {};
  const flag = target.flag;
  const desiredState = target.desired_state || target.desiredState;
  if (!flag || !desiredState) {
    return { success: false, error: `flagd_toggle payload missing flag/desired_state: ${JSON.stringify(payload)}` };
  }
  const response = await flagd.toggleFlag(flag, desiredState);
  return { success: true, flag, desired_state: desiredState, response };
}

function buildRunbookSection(incidentId, head, hypothesis, payload) {
  const lines = [
    `## Occurrence ${new Date().toISOString()} — ${incidentId}`,
    "",
    `**Root cause:** ${hypothesis.root_cause || "(not recorded)"}`,
    `**Confidence:** ${hypothesis.confidence || "unknown"}`,
    `**Detected via:** \`${(head.detected && head.detected.promql_used) || "n/a"}\` — value ${head.detected && head.detected.current_value}, baseline ${head.detected && head.detected.baseline_mean} ± ${head.detected && head.detected.baseline_stddev} (z=${head.detected && head.detected.z_score})`,
    "",
    "**Evidence:**",
    ...(hypothesis.evidence || []).map((e) => `- [${e.source}] ${e.claim} — \`${e.query_or_selector}\` → ${e.observed_value}`),
    "",
    "**Recommended action taken as code fix:**",
    `- ${payload.description || "(no description)"}`,
    "",
  ];
  return lines.join("\n") + "\n";
}

function buildAlertRuleYaml(head, hypothesis) {
  const promql = ((head.detected && head.detected.promql_used) || "").replace(/'/g, "''");
  const rationale = hypothesis.root_cause
    ? `Root cause on this occurrence: ${hypothesis.root_cause}`
    : "(no hypothesis root cause recorded for this occurrence)";
  return [
    "# Auto-proposed alert rule — the exact PromQL that caught this incident.",
    "# Generated by the AI-native incident agent; review before wiring into a real alerting pipeline.",
    `service: ${hypothesis.affected_service || head.service}`,
    `signal_type: ${head.signal_type}`,
    `promql: '${promql}'`,
    `baseline_mean: ${head.detected && head.detected.baseline_mean}`,
    `baseline_stddev: ${head.detected && head.detected.baseline_stddev}`,
    "z_threshold: 3",
    "rationale: |",
    `  ${rationale}`,
    "",
  ].join("\n");
}

// Parallel to buildAlertRuleYaml above, but for a learning.js-driven propose_alert_rule proposal
// specifically: carries the full multi-incident rationale + false-positive note + provenance,
// rather than the single-occurrence stats buildAlertRuleYaml rides along with a code-fix PR.
function buildLearnedAlertRuleYaml(head, payload) {
  const promql = ((head.detected && head.detected.promql_used) || "").replace(/'/g, "''");
  return [
    "# Proposed alert rule — self-learned from repeated occurrences of this signal.",
    "#",
    "# THIS FILE IS A PROPOSAL FOR HUMAN REVIEW, NOT A LIVE RULE. detector.js does not read this",
    "# directory, and never will as part of this feature — activating this rule requires a",
    "# separate, human-authored change to detector.js's SIGNALS map. Merging this PR does not",
    "# turn detection on; it only records that a human reviewed and approved the rule text.",
    `service: ${payload.target.service}`,
    `signal_type: ${payload.target.signal_type}`,
    `promql: '${promql}'`,
    `baseline_mean: ${head.detected && head.detected.baseline_mean}`,
    `baseline_stddev: ${head.detected && head.detected.baseline_stddev}`,
    "z_threshold: 3",
    `generated_by: "agent (self-learned from ${payload.cited_incidents.length} recurrences)"`,
    `derived_from_incidents: [${payload.cited_incidents.map((id) => `"${id}"`).join(", ")}]`,
    "rationale: |",
    `  ${payload.rationale}`,
    "false_positive_note: |",
    `  ${payload.false_positive_note}`,
    "",
  ].join("\n");
}

function buildPostmortemStub(incidentId, hypothesis) {
  return [
    `# Postmortem: ${incidentId} (draft)`,
    "",
    "This is a preliminary stub attached to the remediation PR. A full postmortem citing every",
    "trace event is generated automatically once this incident resolves — see postmortem.js.",
    "",
    `**Headline:** ${hypothesis.headline || "(pending)"}`,
    `**Root cause (current hypothesis):** ${hypothesis.root_cause || "(pending)"}`,
    "",
  ].join("\n");
}

function buildPrBody(incidentId, head, hypothesis, payload) {
  return [
    `## ${hypothesis.headline || "Incident fix"}`,
    "",
    `**Incident:** ${incidentId} · **Service:** ${hypothesis.affected_service || head.service} · **Confidence:** ${hypothesis.confidence}`,
    "",
    `**Root cause:** ${hypothesis.root_cause}`,
    "",
    `**Action:** ${payload.description}`,
    "",
    "**Evidence:**",
    ...(hypothesis.evidence || []).map((e) => `- [${e.source}] ${e.claim} — \`${e.query_or_selector}\` → ${e.observed_value}`),
    "",
    `Full reasoning trace: \`data/incidents/${incidentId}.jsonl\` (local audit log — see the dashboard/CLI for a live view).`,
    "",
    "_Opened automatically by the incident-response agent. Merging is a human decision; opening the PR is treated as a safe, reversible action._",
  ].join("\n");
}

async function buildRemediationPR(incidentId, payload) {
  const head = store.getHead(incidentId);
  const hypothesis = head.latest_hypothesis || {};
  const service = hypothesis.affected_service || head.service || "unknown-service";
  const slug = slugify(service);
  const branch = `incident/${incidentId}-fix`;

  const runbookPath = path.join(REPO_ROOT, "remediations", "runbooks", `${slug}.md`);
  const alertRulePath = path.join(REPO_ROOT, "remediations", "alert-rules", `${slug}.yaml`);
  const postmortemStubPath = path.join(REPO_ROOT, "remediations", "postmortems", `${incidentId}.md`);

  fs.mkdirSync(path.dirname(runbookPath), { recursive: true });
  fs.mkdirSync(path.dirname(alertRulePath), { recursive: true });
  fs.mkdirSync(path.dirname(postmortemStubPath), { recursive: true });

  const runbookHeader = fs.existsSync(runbookPath) ? "" : `# Runbook: ${service}\n\n`;
  fs.appendFileSync(runbookPath, runbookHeader + buildRunbookSection(incidentId, head, hypothesis, payload));
  fs.writeFileSync(alertRulePath, buildAlertRuleYaml(head, hypothesis));
  if (!fs.existsSync(postmortemStubPath)) {
    fs.writeFileSync(postmortemStubPath, buildPostmortemStub(incidentId, hypothesis));
  }

  const prTitle = `Incident fix: ${hypothesis.headline || service} (${incidentId})`;
  const prBody = buildPrBody(incidentId, head, hypothesis, payload);

  try {
    run("git", ["fetch", "origin", "main"]);
    run("git", ["checkout", "-B", branch, "origin/main"]);
    run("git", ["add", "remediations"]);
    const diff = runCapture("git", ["diff", "--cached", "--stat"]);
    if (!diff.trim()) {
      return { success: false, error: "no remediation file changes to commit — nothing new to propose" };
    }
    run("git", ["commit", "-m", `Incident fix: ${service} (${incidentId})`]);
    run("git", ["push", "-u", "origin", branch, "--force"]);
    const prUrl = runCapture("gh", [
      "pr",
      "create",
      "--title",
      prTitle,
      "--body",
      prBody,
      "--base",
      "main",
      "--head",
      branch,
    ]).trim();
    return { success: true, pr_url: prUrl, branch };
  } catch (err) {
    return { success: false, error: String(err.message || err) };
  } finally {
    try {
      run("git", ["checkout", "main"]);
    } catch (_) {
      // best-effort — don't let cleanup failure mask the real result
    }
  }
}

function buildAlertRulePrBody(incidentId, payload) {
  return [
    `## Self-learned alert rule: ${payload.target.service}/${payload.target.signal_type}`,
    "",
    `**Triggering incident:** ${incidentId}`,
    "",
    `**Rationale:** ${payload.rationale}`,
    "",
    `**False-positive risk:** ${payload.false_positive_note}`,
    "",
    `**Cited incidents:** ${payload.cited_incidents.join(", ")}`,
    "",
    "**This PR does not turn detection on.** `detector.js` does not read `remediations/alert-" +
      "rules/` — activating this rule requires a separate, human-authored change to `detector.js`'s " +
      "`SIGNALS` map. Merging here only records human review of the rule text itself.",
    "",
    "_Opened automatically by the incident-response agent's self-learning loop " +
      "(src/learning.js). Merging is a human decision; opening the PR is treated as a safe, " +
      "reversible action, same as a code-fix PR._",
  ].join("\n");
}

// Parallel to buildRemediationPR: same git plumbing, but the artifact is a standalone proposed
// alert rule (learning.js-driven) rather than a runbook+alert-rule+postmortem bundle tied to a
// code fix. Reuses the module-level run/runCapture/slugify helpers above.
async function buildAlertRulePR(incidentId, payload) {
  const head = store.getHead(incidentId);
  const service = payload.target.service || head.service || "unknown-service";
  const signalType = payload.target.signal_type || head.signal_type || "signal";
  const slug = `${slugify(service)}-${slugify(signalType)}`;
  const branch = `incident/${incidentId}-alert-rule`;

  const alertRulePath = path.join(REPO_ROOT, "remediations", "alert-rules", `${slug}.yaml`);
  fs.mkdirSync(path.dirname(alertRulePath), { recursive: true });
  fs.writeFileSync(alertRulePath, buildLearnedAlertRuleYaml(head, payload));

  const prTitle = `Proposed alert rule: ${service}/${signalType} (self-learned, ${incidentId})`;
  const prBody = buildAlertRulePrBody(incidentId, payload);

  try {
    run("git", ["fetch", "origin", "main"]);
    run("git", ["checkout", "-B", branch, "origin/main"]);
    run("git", ["add", "remediations"]);
    const diff = runCapture("git", ["diff", "--cached", "--stat"]);
    if (!diff.trim()) {
      return { success: false, error: "no alert-rule file changes to commit — nothing new to propose" };
    }
    run("git", ["commit", "-m", `Proposed alert rule: ${service}/${signalType} (${incidentId})`]);
    run("git", ["push", "-u", "origin", branch, "--force"]);
    const prUrl = runCapture("gh", [
      "pr",
      "create",
      "--title",
      prTitle,
      "--body",
      prBody,
      "--base",
      "main",
      "--head",
      branch,
    ]).trim();
    return { success: true, pr_url: prUrl, branch };
  } catch (err) {
    return { success: false, error: String(err.message || err) };
  } finally {
    try {
      run("git", ["checkout", "main"]);
    } catch (_) {
      // best-effort — don't let cleanup failure mask the real result
    }
  }
}

// Parallel to buildLearnedAlertRuleYaml/buildAlertRulePR, but for a brand-new signal type the
// agent noticed mid-investigation (not one of detector.js's 5 built-in SIGNALS families).
function buildSignalTypeYaml(incidentId, payload) {
  const promql = String(payload.promql || "").replace(/'/g, "''");
  return [
    "# Proposed new signal type — the agent noticed an anomalous metric mid-investigation that",
    "# isn't one of detector.js's built-in SIGNALS families.",
    "#",
    "# THIS FILE IS A PROPOSAL FOR HUMAN REVIEW, NOT A LIVE SIGNAL. detector.js does not read this",
    "# directory — activating it requires a human to run scripts/activate-alert-rule.js against",
    "# this incident's proposal. Merging this PR only records that a human reviewed the proposed",
    "# query; it does not turn detection on by itself.",
    `signal_type: ${payload.signal_type}`,
    `entity_label: ${payload.entity_label}`,
    `direction: ${payload.direction}`,
    `promql: '${promql}'`,
    `observed_value: ${payload.observed_value}`,
    `source_incident: "${incidentId}"`,
    "rationale: |",
    `  ${payload.rationale}`,
    "",
  ].join("\n");
}

function buildSignalTypePrBody(incidentId, payload) {
  return [
    `## Proposed new signal type: ${payload.signal_type}`,
    "",
    `**Triggering incident:** ${incidentId}`,
    "",
    `**Query:** \`${payload.promql}\``,
    `**Entity label:** ${payload.entity_label} · **Direction:** ${payload.direction}`,
    "",
    `**Observed value:** ${payload.observed_value}`,
    "",
    `**Rationale:** ${payload.rationale}`,
    "",
    "**This PR does not turn detection on.** `detector.js` does not read `remediations/signal-" +
      "types/` — activating this signal requires a human to run `scripts/activate-alert-rule.js` " +
      "against this proposal. Merging here only records human review of the proposed query.",
    "",
    "_Opened automatically by the incident-response agent the instant it noticed a metric worth " +
      "permanently watching, mid-investigation. Merging is a human decision; opening the PR is " +
      "treated as a safe, reversible action, same as a code-fix or alert-rule PR._",
  ].join("\n");
}

// Parallel to buildAlertRulePR: same git plumbing, but the artifact is a proposed *new* signal
// type (agent-noticed metric, no prior SIGNALS entry) rather than a threshold rule for an
// existing one. Reuses the module-level run/runCapture/slugify helpers above.
async function buildSignalTypePR(incidentId, payload) {
  const slug = slugify(payload.signal_type);
  const branch = `incident/${incidentId}-signal-type`;

  const signalTypePath = path.join(REPO_ROOT, "remediations", "signal-types", `${slug}.yaml`);
  fs.mkdirSync(path.dirname(signalTypePath), { recursive: true });
  fs.writeFileSync(signalTypePath, buildSignalTypeYaml(incidentId, payload));

  const prTitle = `Proposed new signal type: ${payload.signal_type} (${incidentId})`;
  const prBody = buildSignalTypePrBody(incidentId, payload);

  try {
    run("git", ["fetch", "origin", "main"]);
    run("git", ["checkout", "-B", branch, "origin/main"]);
    run("git", ["add", "remediations"]);
    const diff = runCapture("git", ["diff", "--cached", "--stat"]);
    if (!diff.trim()) {
      return { success: false, error: "no signal-type file changes to commit — nothing new to propose" };
    }
    run("git", ["commit", "-m", `Proposed new signal type: ${payload.signal_type} (${incidentId})`]);
    run("git", ["push", "-u", "origin", branch, "--force"]);
    const prUrl = runCapture("gh", [
      "pr",
      "create",
      "--title",
      prTitle,
      "--body",
      prBody,
      "--base",
      "main",
      "--head",
      branch,
    ]).trim();
    return { success: true, pr_url: prUrl, branch };
  } catch (err) {
    return { success: false, error: String(err.message || err) };
  } finally {
    try {
      run("git", ["checkout", "main"]);
    } catch (_) {
      // best-effort — don't let cleanup failure mask the real result
    }
  }
}

async function executeProposal(incidentId, proposal, actor) {
  let result;
  try {
    if (proposal.action_type === "flagd_toggle") {
      result = await executeFlagToggle(proposal.current_payload);
    } else if (proposal.action_type === "code_fix_pr") {
      result = await buildRemediationPR(incidentId, proposal.current_payload);
    } else if (proposal.action_type === "propose_alert_rule") {
      result = await buildAlertRulePR(incidentId, proposal.current_payload);
    } else if (proposal.action_type === "propose_signal_type") {
      result = await buildSignalTypePR(incidentId, proposal.current_payload);
    } else {
      result = { success: false, error: `unknown action_type ${proposal.action_type}` };
    }
  } catch (err) {
    result = { success: false, error: String(err.message || err) };
  }

  store.appendEvent(incidentId, {
    type: "action_executed",
    proposal_id: proposal.id,
    patch: { status: result.success ? "executed" : "failed", executed_result: result, approved_by: proposal.approved_by || actor },
  });

  return result;
}

async function approveProposal(incidentId, proposalId, approvedBy = "human") {
  findProposal(incidentId, proposalId);
  store.appendEvent(incidentId, {
    type: "proposal_approved",
    proposal_id: proposalId,
    patch: { status: "approved", approved_by: approvedBy },
  });
  const approved = findProposal(incidentId, proposalId);
  const result = await executeProposal(incidentId, approved, approvedBy);

  try {
    learning.recordOutcome(incidentId);
  } catch (err) {
    console.error(`[learning] recordOutcome(${incidentId}) failed after approve:`, err.message);
  }

  const head = store.getHead(incidentId);
  const stillPending = (head.proposals || []).some((p) => ["pending", "edited"].includes(p.status));
  if (!stillPending && head.status !== "resolved") {
    store.appendEvent(incidentId, { type: "status_change", from: head.status, to: "monitoring" });
  }
  return result;
}

// Called by rca-agent.js the instant a hypothesis is submitted. Turns each recommended_action
// into a Proposal and applies the autonomy gate — some may auto-execute right away (real,
// unprompted Agency), others wait for a human via approveProposal/editProposal/rejectProposal.
async function handleNewHypothesis(incidentId, hypothesis) {
  const recommended = hypothesis.recommended_actions || [];
  if (recommended.length === 0) return;

  let anyExecuted = false;
  let anyPending = false;

  for (const action of recommended) {
    const proposal = createProposal(incidentId, action);
    let decision = determineAction(proposal.autonomy_mode, proposal.risk_level, proposal.approval_threshold);

    // Observed live: the model can submit a flagd_toggle action without target.flag/
    // desired_state (schema doesn't force nested fields). Auto-executing that just fails with
    // an opaque "undefined -> undefined" error. Malformed payload -> always needs a human to
    // fill in or reject, never a blind execute attempt regardless of autonomy mode.
    if (proposal.action_type === "flagd_toggle" && decision === "execute") {
      const t = proposal.current_payload.target || {};
      if (!t.flag || !(t.desired_state || t.desiredState)) decision = "recommend";
    }

    if (decision === "execute") {
      await executeProposal(incidentId, proposal, "agent (auto)");
      anyExecuted = true;
    } else {
      anyPending = true;
    }
  }

  // Learning's own proposal (if any) rides through the exact same autonomy gate as any other
  // recommended action — same determineAction/executeProposal call, just triggered by recurrence
  // history rather than this turn's hypothesis. This is what makes it real, unprompted Agency
  // (auto_low genuinely opens the PR) rather than a suggestion that just sits there.
  try {
    const learnedProposal = await learning.checkAndProposeAlertRule(incidentId, store.getHead(incidentId), hypothesis);
    if (learnedProposal) {
      const decision = determineAction(
        learnedProposal.autonomy_mode,
        learnedProposal.risk_level,
        learnedProposal.approval_threshold
      );
      if (decision === "execute") {
        await executeProposal(incidentId, learnedProposal, "agent (auto, self-learned)");
        anyExecuted = true;
      } else {
        anyPending = true;
      }
    }
  } catch (err) {
    console.error(`[learning] checkAndProposeAlertRule(${incidentId}) failed:`, err.message);
  }

  const head = store.getHead(incidentId);
  if (head.status === "resolved") return;
  if (anyPending) {
    store.appendEvent(incidentId, { type: "status_change", from: head.status, to: "awaiting_approval" });
  } else if (anyExecuted) {
    store.appendEvent(incidentId, { type: "status_change", from: head.status, to: "monitoring" });
  }
}

module.exports = {
  determineAction,
  createProposal,
  editProposal,
  rejectProposal,
  approveProposal,
  executeProposal,
  handleNewHypothesis,
  buildRemediationPR,
  buildAlertRulePR,
  buildSignalTypePR,
};
