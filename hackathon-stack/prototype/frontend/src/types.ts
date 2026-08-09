// Shapes mirror src/store.js's foldEvent()/appendEvent() exactly — this file has no independent
// opinion about what an incident "should" look like, it just types what the backend actually
// emits. See src/store.js, src/rca-agent.js, src/actions.js, src/postmortem.js for the source of
// truth; keep this in sync with those, not the other way around.

export interface IncidentSummary {
  id: string;
  status: string;
  service: string;
  updated_at: string;
  created_at: string;
  headline: string | null;
}

export interface Evidence {
  claim: string;
  source: string;
  query_or_selector: string;
  observed_value: string;
  timestamp?: string;
}

export interface RecommendedAction {
  description: string;
  type: string;
  risk_level: string;
  target?: Record<string, unknown>;
}

export interface Hypothesis {
  ts: string;
  turn: number;
  headline: string;
  confidence: string;
  root_cause: string;
  affected_service: string;
  evidence: Evidence[];
  recommended_actions: RecommendedAction[];
  contradicts_previous: boolean;
  revision_note: string | null;
}

export interface Proposal {
  id: string;
  incident_id: string;
  action_type: string;
  status: string;
  risk_level: string;
  autonomy_mode: string;
  approval_threshold: string;
  original_payload: Record<string, unknown>;
  current_payload: Record<string, unknown> & { description?: string };
  edit_history: unknown[];
  approved_by: string | null;
  executed_result: Record<string, unknown> | null;
}

export interface DetectedSignal {
  service: string;
  container_name?: string | null;
  signal_type: string;
  promql_used: string;
  current_value: number | null;
  baseline_mean: number;
  baseline_stddev: number;
  z_score: number;
  reason?: string;
}

export interface IncidentHead {
  id: string;
  seq: number;
  updated_at: string;
  status: string;
  service: string;
  container_name: string | null;
  signal_type: string;
  detected: DetectedSignal;
  hypotheses: Hypothesis[];
  latest_hypothesis: Hypothesis | null;
  proposals: Proposal[];
  recovery_checks: unknown[];
  postmortem_path: string | null;
}

// Trace events are a discriminated-by-`type` union in principle, but the backend's event shapes
// vary enough (detected/hypothesis/tool_call/etc. each carry different fields) that typing them
// as `any`-fielded records here is honest rather than fighting the real JSONL shape with unsound
// casts. `type` and the envelope fields are the only things every event guarantees.
export interface TraceEvent {
  seq: number;
  ts: string;
  type: string;
  [key: string]: unknown;
}

// Mirrors src/topology.js's cache shape exactly — see its refresh().
export interface TopologyOverlayEntry {
  incident_id: string;
  cited_evidence: string;
}

export interface TopologyNode {
  id: string;
  health: "critical" | "recovering" | "nominal";
  on_active_investigation: TopologyOverlayEntry[] | null;
}

export interface TopologyEdge {
  from: string;
  to: string;
  call_count: number;
  sample_span_name: string;
  sample_trace_id: string;
  on_active_investigation: TopologyOverlayEntry[] | null;
}

export interface TopologySnapshot {
  nodes: TopologyNode[];
  edges: TopologyEdge[];
  lastRefreshed: number;
  lastError: string | null;
}

// Mirrors src/correlate.js's persisted record shape exactly.
export interface CorrelationGroup {
  incident_ids: string[];
  shared_cause_summary: string;
  cited_evidence: string[];
}

export interface CorrelationRecord {
  generated_at: string;
  open_incident_ids: string[];
  groups: CorrelationGroup[];
  independent_note: string;
  error?: string;
}

export interface ActivatedSignalEvent {
  incident_id: string;
  ts: string;
  activated_signal: unknown;
}

// Mirrors src/server.js's GET /api/command-center rollup exactly.
export interface CommandCenterData {
  correlation: CorrelationRecord | null;
  open_incidents: IncidentSummary[];
  awaiting_approval_count: number;
  recently_activated_signals: ActivatedSignalEvent[];
  topology_summary: { node_count: number; unhealthy_count: number };
}
