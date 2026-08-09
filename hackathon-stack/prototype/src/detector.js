// The unprompted detection + recovery loop — this is where Agency actually lives. Nobody
// clicks a button to start an investigation; this loop notices on its own and kicks the RCA
// agent off.
//
// PRIMARY trigger is ALWAYS a telemetry anomaly via Mimir — never the flagd /list state.
// Watching the fault-injector's own answer key would be fake observability. flagd state is
// polled by the RCA agent's read-only list_flags tool, only ever as corroboration on an
// already-open investigation.
//
// "Notice something" = statistical deviation (EWMA mean/stddev, z-score), not a magic number,
// and the thresholds that define deviation live in config/detection.json — a file with NO
// import path from actions.js or any RCA tool. There is no code by which "resolving" an
// incident could loosen the detector's own thresholds. That boundary is structural, not a
// policy someone has to remember.

const fs = require("fs");
const path = require("path");

const cfg = require("../config/detection.json");
const lgtm = require("./lgtm-client");
const discovery = require("./discovery");
const store = require("./store");
const correlate = require("./correlate");

// Human-gated activation registry — a SEPARATE, additive detection path from SIGNALS below.
// The only writer is scripts/activate-alert-rule.js, a standalone human-run script with zero
// require from actions.js/learning.js/rca-agent.js. Nothing in this file, and nothing an
// incident-response code path does, ever writes here — this is the compliant version of "the
// agent's learned rules take effect": only after a human deliberately promotes one.
const ACTIVATED_SIGNALS_PATH = path.join(__dirname, "..", "config", "activated-signals.json");

function loadActivatedSignals() {
  try {
    const raw = JSON.parse(fs.readFileSync(ACTIVATED_SIGNALS_PATH, "utf8"));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return []; // missing/malformed file — treat as "nothing activated yet", never crash the loop
  }
}

const SIGNALS = {
  error_rate: {
    entityLabel: "service_name",
    promql:
      'sum by (service_name) (rate(traces_span_metrics_calls_total{status_code="STATUS_CODE_ERROR"}[2m])) / sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))',
    useFloorJump: true,
    direction: "rise",
  },
  latency_p95: {
    entityLabel: "service_name",
    promql:
      "histogram_quantile(0.95, sum by (le, service_name) (rate(traces_span_metrics_duration_milliseconds_bucket[5m])))",
    useFloorJump: false,
    direction: "rise",
  },
  cpu: {
    entityLabel: "container_name",
    promql: "container_cpu_utilization_ratio",
    useFloorJump: false,
    direction: "rise",
  },
  memory: {
    entityLabel: "container_name",
    promql: "container_memory_percent_ratio",
    useFloorJump: false,
    direction: "rise",
  },
  // Closes a real gap found live 2026-08-09 (see KNOWN-LIMITATIONS.md #1): paymentUnreachable
  // sometimes makes payment go completely silent rather than error, which drives error_rate's
  // ratio to 0/0=NaN and leaves it undetectable there. This signal watches raw call volume per
  // service for a DROP against its own baseline — same EWMA/z-score machinery, just the
  // opposite direction, plus explicit handling below for the "entity has no rows at all this
  // tick" case that a normal rise-only signal would never need to consider.
  traffic_volume: {
    entityLabel: "service_name",
    promql: "sum by (service_name) (rate(traces_span_metrics_calls_total[2m]))",
    useFloorJump: false,
    direction: "drop",
  },
};

// Entity -> open incident id, for the two exact signals it's tracking. Rebuilt from disk at
// startup so a restart doesn't forget what's already open.
const activeByKey = new Map();

function baselineKey(signalKey, entityName) {
  return `${signalKey}:${entityName}`;
}

function updateEwma(baseline, key, value, alpha) {
  const prev = baseline[key];
  if (!prev) {
    baseline[key] = { mean: value, var: 0, n: 1 };
    return baseline[key];
  }
  const diff = value - prev.mean;
  const mean = prev.mean + alpha * diff;
  const variance = (1 - alpha) * (prev.var + alpha * diff * diff);
  baseline[key] = { mean, var: variance, n: prev.n + 1 };
  return baseline[key];
}

function zScoreOf(baseline, key) {
  const b = baseline[key];
  if (!b) return null;
  const stddev = Math.sqrt(b.var);
  return { mean: b.mean, stddev, n: b.n };
}

async function evaluateSignal(signalKey, def) {
  let json;
  try {
    json = await lgtm.queryMetric(def.promql);
  } catch (err) {
    return { error: String(err.message || err), candidates: [] };
  }
  const results = (json.data && json.data.result) || [];
  const baseline = store.loadBaseline();
  const candidates = [];

  for (const series of results) {
    const entityName = series.metric[def.entityLabel];
    if (!entityName) continue;
    const value = parseFloat(series.value[1]);
    // error_rate's ratio is 0/0=NaN when an entity has zero calls at all this tick (confirmed
    // live 2026-08-09 against paymentUnreachable — see KNOWN-LIMITATIONS.md #1). Correctly skip
    // rather than fabricate a value here; the traffic_volume signal below is what actually
    // catches "this entity went silent" via the missing-row branch after this loop.
    if (Number.isNaN(value)) continue;

    const key = baselineKey(signalKey, entityName);
    const openId = activeByKey.get(key);

    // Don't let an ongoing fault get normalized into "new normal": skip baseline updates for
    // an (entity, signal) pair that already has an open incident tracking it.
    if (!openId) updateEwma(baseline, key, value, cfg.baseline_ewma_alpha);

    const stats = zScoreOf(baseline, key);
    if (!stats || stats.n < cfg.warmup_ticks) continue; // still warming up, don't judge yet
    if (openId) continue; // already tracked, handled by recovery re-check instead

    const z = stats.stddev > 1e-9 ? (value - stats.mean) / stats.stddev : null;
    const floorJump = def.useFloorJump && value - stats.mean >= cfg.absolute_error_floor_jump;
    const zBreach = z !== null && (def.direction === "drop" ? z <= -cfg.z_threshold_k : z >= cfg.z_threshold_k);

    if (zBreach || floorJump) {
      candidates.push({
        signalKey,
        entityLabel: def.entityLabel,
        entityName,
        value,
        promql: def.promql,
        baselineMean: stats.mean,
        baselineStddev: stats.stddev,
        zScore: z,
        reason: zBreach ? "z_score" : "floor_jump",
      });
    }
  }

  // "drop" signals need one more check a "rise" signal never does: an entity that goes
  // completely silent doesn't appear in `results` at all (no rows = no value to compute a
  // z-score from in the loop above), so it would otherwise be invisible. Compare the known
  // entity universe (from discovery, the same source the watch-list itself is built from — not
  // a hardcoded service list) against who actually showed up this tick, and judge the missing
  // ones against their last known baseline instead of a live value.
  if (def.direction === "drop") {
    const seen = new Set(results.map((s) => s.metric[def.entityLabel]).filter(Boolean));
    const universe =
      def.entityLabel === "service_name"
        ? discovery.getCache().serviceNames
        : discovery.getCache().containerNames;
    for (const entityName of universe) {
      if (seen.has(entityName)) continue;
      const key = baselineKey(signalKey, entityName);
      if (activeByKey.has(key)) continue; // already an open incident tracking this entity+signal
      const stats = zScoreOf(baseline, key);
      if (!stats || stats.n < cfg.warmup_ticks) continue; // never established a "normal" to miss
      if (stats.stddev <= 1e-9) continue; // baseline itself is ~always zero — silence isn't news
      const z = (0 - stats.mean) / stats.stddev;
      if (z <= -cfg.z_threshold_k) {
        candidates.push({
          signalKey,
          entityLabel: def.entityLabel,
          entityName,
          value: 0,
          promql: def.promql,
          baselineMean: stats.mean,
          baselineStddev: stats.stddev,
          zScore: z,
          reason: "silence",
        });
      }
    }
  }

  store.saveBaseline(baseline);
  return { candidates };
}

// Second, independent detection mechanism from evaluateSignal above: a FROZEN threshold
// (baseline_mean/stddev captured once, at activation time — never updated by EWMA) instead of a
// live-adapting baseline. That's the entire point: immune to the "baseline drifts to normalize
// the fault" problem that's exactly why this (service, signal_type) pair recurred enough times
// to get proposed in the first place. Falls back to the entry's own embedded promql/entity_label/
// direction when signal_type isn't one of the 5 built-in SIGNALS keys (a propose_signal_type-
// sourced entry, which was never in SIGNALS in the first place) — never writes to SIGNALS, never
// reads config/detection.json for anything but its own already-imported constants below.
async function evaluateActivatedSignal(entry) {
  const builtin = SIGNALS[entry.signal_type];
  const def = builtin || { entityLabel: entry.entity_label, promql: entry.promql, direction: entry.direction };
  if (!def.entityLabel || !def.promql || !def.direction) return null; // malformed — skip, don't crash

  const key = baselineKey(entry.signal_type, entry.service);
  if (activeByKey.has(key)) return null; // already tracked, by either detection path

  let json;
  try {
    json = await lgtm.queryMetric(def.promql);
  } catch {
    return null; // transient query failure — try again next tick
  }
  const results = (json.data && json.data.result) || [];
  const series = results.find((s) => s.metric[def.entityLabel] === entry.service);

  const hasFrozenBaseline = typeof entry.baseline_mean === "number" && typeof entry.baseline_stddev === "number";

  if (hasFrozenBaseline) {
    const stddev = entry.baseline_stddev;
    let value, z;
    if (series) {
      value = parseFloat(series.value[1]);
      if (Number.isNaN(value)) return null;
      z = stddev > 1e-9 ? (value - entry.baseline_mean) / stddev : null;
    } else if (def.direction === "drop") {
      // Same convention as evaluateSignal's own missing-entity branch: for a "drop" signal,
      // absence this tick IS the bad condition, judged against the frozen baseline.
      value = 0;
      z = stddev > 1e-9 ? (0 - entry.baseline_mean) / stddev : null;
    } else {
      return null; // rise signal, no rows this tick — nothing to judge
    }

    const breach = z !== null && (def.direction === "drop" ? z <= -entry.z_multiplier : z >= entry.z_multiplier);
    if (!breach) return null;

    return {
      signalKey: entry.signal_type,
      entityLabel: def.entityLabel,
      entityName: entry.service,
      value,
      promql: def.promql,
      baselineMean: entry.baseline_mean,
      baselineStddev: entry.baseline_stddev,
      zScore: z,
      reason: "activated_learned_rule",
    };
  }

  // Adaptive-bootstrap path (propose_signal_type-sourced entry): no prior history exists for a
  // signal that was never in SIGNALS, so freezing a threshold off one sample would be meaningless
  // (stddev≈0). Reuse the exact same EWMA/z-score machinery the built-in SIGNALS loop above uses,
  // under a namespaced `custom:<entry.id>` key so it can never collide with a built-in or a
  // frozen-rule baseline in the same baseline.json. Requires the same warmup discipline
  // (cfg.warmup_ticks) a brand-new built-in signal gets before it can ever fire a breach.
  const baseline = store.loadBaseline();
  const bootstrapKey = `custom:${entry.id}`;
  let value;
  if (series) {
    value = parseFloat(series.value[1]);
    if (Number.isNaN(value)) return null;
  } else if (def.direction === "drop") {
    value = 0;
  } else {
    return null; // rise signal, no rows this tick — nothing to judge or warm up on
  }

  updateEwma(baseline, bootstrapKey, value, cfg.baseline_ewma_alpha);
  const stats = zScoreOf(baseline, bootstrapKey);
  store.saveBaseline(baseline);
  if (!stats || stats.n < cfg.warmup_ticks) return null; // still warming up, don't judge yet

  const z = stats.stddev > 1e-9 ? (value - stats.mean) / stats.stddev : null;
  const breach = z !== null && (def.direction === "drop" ? z <= -cfg.z_threshold_k : z >= cfg.z_threshold_k);
  if (!breach) return null;

  return {
    signalKey: entry.signal_type,
    entityLabel: def.entityLabel,
    entityName: entry.service,
    value,
    promql: def.promql,
    baselineMean: stats.mean,
    baselineStddev: stats.stddev,
    zScore: z,
    reason: "activated_new_signal_type",
  };
}

async function handleCandidate(candidate, rcaAgent) {
  const key = baselineKey(candidate.signalKey, candidate.entityName);
  if (activeByKey.has(key)) return; // raced with itself between scan and here

  // A second signal firing on an entity that ALREADY has an open incident (any signal) is new
  // evidence for that same investigation, not a second incident — avoids the "two flags/two
  // signals on one service look like two incidents" trap.
  const existingSameEntity = [...activeByKey.entries()].find(([k]) => k.endsWith(`:${candidate.entityName}`));
  if (existingSameEntity) {
    const [, incidentId] = existingSameEntity;
    await rcaAgent.reinvestigate(incidentId, {
      note: `Additional deviation detected on the same entity (${candidate.entityName}): ${candidate.signalKey} at ${candidate.value} (baseline ${candidate.baselineMean.toFixed(4)} ± ${candidate.baselineStddev.toFixed(4)}).`,
    });
    return;
  }

  const entityType = candidate.entityLabel === "service_name" ? "service" : "container";
  const head = store.createIncident({
    service: candidate.entityName,
    container_name: entityType === "container" ? candidate.entityName : null,
    entity_type: entityType,
    signal_type: candidate.signalKey,
    promql_used: candidate.promql,
    current_value: candidate.value,
    baseline_mean: candidate.baselineMean,
    baseline_stddev: candidate.baselineStddev,
    z_score: candidate.zScore,
    reason: candidate.reason,
  });
  activeByKey.set(key, head.id);
  return head;
}

// Must stay the exact inverse of the breach predicate in evaluateSignal() (zBreach || floorJump)
// below — confirmed live 2026-08-09 via a controlled paymentUnreachable fault: the old version
// here only ever re-checked the z-score half of that OR, so a floor_jump-detected incident (z
// under threshold, but an absolute jump over cfg.absolute_error_floor_jump — exactly how
// error_rate signals get caught early) could get marked "clean" on the very next tick with the
// metric provably UNCHANGED, because z alone never crossed cfg.z_threshold_k in either check.
// Recomputing both halves here, the same way, is what makes "resolved" actually mean "the thing
// that opened this is no longer true" instead of "the half of it we happened to re-test passed."
function isWithinBaseline(value, mean, stddev, def) {
  if (value === null || Number.isNaN(value)) {
    // For a "drop"/silence signal, absence of data on a recheck IS the bad condition being
    // tracked (see the absent-entity block in evaluateSignal()) — still missing means still
    // silent, not resolved. Only rise-direction signals (error_rate/latency/cpu/memory) get to
    // treat "no data" as "nothing bad observable"; there, no rows genuinely means nothing to flag.
    return def.direction !== "drop";
  }
  const z = stddev > 1e-9 ? (value - mean) / stddev : null;
  const zBreach = z !== null && (def.direction === "drop" ? z <= -cfg.z_threshold_k : z >= cfg.z_threshold_k);
  const floorJump = def.useFloorJump && value - mean >= cfg.absolute_error_floor_jump;
  return !zBreach && !floorJump;
}

function countTrailingClean(recoveryChecks) {
  let count = 0;
  for (let i = recoveryChecks.length - 1; i >= 0; i--) {
    if (recoveryChecks[i].status === "clean") count++;
    else break;
  }
  return count;
}

async function recheckOpenIncidents(rcaAgent, postmortem) {
  for (const id of store.getOpenIncidentIds()) {
    const head = store.getHead(id);
    if (!head || !head.detected) continue;
    const def = SIGNALS[head.signal_type];
    if (!def) continue;

    let json;
    try {
      json = await lgtm.queryMetric(head.detected.promql_used);
    } catch (err) {
      continue; // transient query failure — try again next tick, don't fabricate a value
    }
    const results = (json.data && json.data.result) || [];
    const series = results.find((s) => s.metric[def.entityLabel] === head.service);
    const currentValue = series ? parseFloat(series.value[1]) : null;

    const clean = isWithinBaseline(currentValue, head.detected.baseline_mean, head.detected.baseline_stddev, def);
    const consecutive = clean ? countTrailingClean(head.recovery_checks || []) + 1 : 0;

    store.appendEvent(id, {
      type: "recovery_check",
      signal_recheck: { promql: head.detected.promql_used, current_value: currentValue },
      status: clean ? "clean" : "still_bad",
    });

    if (clean && consecutive >= cfg.recovery_clean_checks_required && head.status !== "resolved") {
      store.appendEvent(id, { type: "status_change", from: head.status, to: "resolved" });
      const key = baselineKey(head.signal_type, head.service);
      activeByKey.delete(key);
      postmortem.generatePostmortem(id).catch((err) => {
        console.error(`[postmortem] ${id} failed:`, err.message);
      });
    } else if (!clean && head.status === "monitoring") {
      // "monitoring" = a proposed action was already executed and we're watching for effect.
      // Still bad on recheck is the malleability moment: don't declare victory, tell the RCA
      // agent its fix didn't hold so it can revise instead of staying stuck.
      await rcaAgent.reinvestigate(id, {
        note: `Action was executed but the signal is still bad on recheck (current=${currentValue}, baseline=${head.detected.baseline_mean}). The proposed fix did not resolve this — revise the hypothesis.`,
      });
    }
  }
}

async function tick(rcaAgent, postmortem) {
  await discovery.ensureFresh(cfg.discovery_refresh_ms);

  for (const [signalKey, def] of Object.entries(SIGNALS)) {
    const { candidates, error } = await evaluateSignal(signalKey, def);
    if (error) {
      console.error(`[detector] ${signalKey} query failed: ${error}`);
      continue;
    }
    for (const candidate of candidates) {
      const head = await handleCandidate(candidate, rcaAgent);
      if (head) {
        rcaAgent.investigate(head.id).catch((err) => {
          console.error(`[rca] ${head.id} investigate() failed:`, err.message);
        });
      }
    }
  }

  // Human-gated activation path (Fix 1) — reads config/activated-signals.json fresh every tick
  // (cheap, small file, no caching complexity needed). This file's only writer is the standalone
  // scripts/activate-alert-rule.js; nothing here ever appends to it, so this loop can never grow
  // itself new coverage on its own — only react to what a human already activated.
  for (const entry of loadActivatedSignals()) {
    const candidate = await evaluateActivatedSignal(entry);
    if (candidate) {
      const head = await handleCandidate(candidate, rcaAgent);
      if (head) {
        rcaAgent.investigate(head.id).catch((err) => {
          console.error(`[rca] ${head.id} investigate() failed:`, err.message);
        });
      }
    }
  }

  await recheckOpenIncidents(rcaAgent, postmortem);

  // Cross-incident correlation — same "fires on real state change" placement as
  // recheckOpenIncidents above, not a timer or a click. correlate.js itself no-ops unless the
  // set of open incident ids actually changed and a cooldown has elapsed.
  correlate.maybeCorrelate(store.getOpenIncidentIds()).catch((err) => {
    console.error("[correlate] maybeCorrelate failed:", err.message);
  });
}

function rebuildActiveFromDisk() {
  for (const row of store.listIncidents()) {
    if (["resolved", "closed"].includes(row.status)) continue;
    const head = store.getHead(row.id);
    if (head && head.detected) {
      activeByKey.set(baselineKey(head.signal_type, head.service), head.id);
    }
  }
}

function start(rcaAgent, postmortem, onTick) {
  rebuildActiveFromDisk();
  const run = () =>
    tick(rcaAgent, postmortem)
      .then(() => onTick && onTick())
      .catch((err) => console.error("[detector] tick failed:", err));
  run();
  return setInterval(run, cfg.poll_interval_ms);
}

module.exports = { start, tick, evaluateSignal, SIGNALS };
