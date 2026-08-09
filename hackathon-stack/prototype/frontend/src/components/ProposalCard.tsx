import { useState } from "react";
import type { Proposal } from "../types";
import { api } from "../api";

// Ownership without recklessness, rendered inline in the chat flow instead of a separate
// form/panel — see actions.js: approve always executes current_payload (never silently reverts
// to the original draft), and editing appends a diffed history entry server-side.

type FieldDraft = { value: string; isJson: boolean };

function isPrimitive(v: unknown): v is string | number | boolean {
  return typeof v === "string" || typeof v === "number" || typeof v === "boolean";
}

// One input per real key in current_payload instead of one raw-JSON blob — the common edit
// (a description or a threshold) is a normal field; only genuinely nested values (rare in this
// app's payload shapes: propose_ticket/propose_change/propose_runbook/propose_alert_rule/
// propose_signal_type/propose_oncall_override) ever fall back to JSON, and then only for that
// one field, not the whole object.
function buildFieldDrafts(payload: Record<string, unknown>): Record<string, FieldDraft> {
  const drafts: Record<string, FieldDraft> = {};
  for (const [key, value] of Object.entries(payload)) {
    drafts[key] = isPrimitive(value)
      ? { value: String(value), isJson: false }
      : { value: JSON.stringify(value, null, 2), isJson: true };
  }
  return drafts;
}

function coerceField(original: unknown, raw: string, isJson: boolean): unknown {
  if (isJson) return JSON.parse(raw);
  if (typeof original === "number") {
    const n = Number(raw);
    if (Number.isNaN(n)) throw new Error(`"${raw}" is not a number`);
    return n;
  }
  if (typeof original === "boolean") return raw === "true";
  return raw;
}

export function ProposalCard({
  incidentId,
  proposal,
  onChanged,
}: {
  incidentId: string;
  proposal: Proposal;
  onChanged: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [fields, setFields] = useState<Record<string, FieldDraft>>({});
  const [rejecting, setRejecting] = useState(false);
  const [rejectNote, setRejectNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editable = proposal.status === "pending" || proposal.status === "edited";

  function startEdit() {
    setFields(buildFieldDrafts(proposal.current_payload));
    setError(null);
    setEditing(true);
  }

  function setFieldValue(key: string, value: string) {
    setFields((f) => ({ ...f, [key]: { ...f[key], value } }));
  }

  async function saveEdit() {
    let payload: Record<string, unknown>;
    try {
      payload = {};
      for (const [key, draft] of Object.entries(fields)) {
        payload[key] = coerceField(proposal.current_payload[key], draft.value, draft.isJson);
      }
    } catch (err) {
      setError("Invalid value: " + (err as Error).message);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await api.editProposal(incidentId, proposal.id, payload, "edited via dashboard");
      setEditing(false);
      onChanged();
    } catch (err) {
      setError("Save failed: " + (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function approve() {
    setError(null);
    setBusy(true);
    try {
      await api.approveProposal(incidentId, proposal.id);
      onChanged();
    } catch (err) {
      setError("Approve failed: " + (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function confirmReject() {
    setError(null);
    setBusy(true);
    try {
      await api.rejectProposal(incidentId, proposal.id, rejectNote);
      setRejecting(false);
      setRejectNote("");
      onChanged();
    } catch (err) {
      setError("Reject failed: " + (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="row">
      <div className="bubble proposal-card">
        <div className="status">
          {proposal.status}
          {proposal.status === "edited" && <span className="edited-tag">EDITED</span>}
        </div>
        <div>
          <strong>[{proposal.action_type}]</strong> {proposal.current_payload.description || ""}
        </div>
        <div className="risk">
          risk: {proposal.risk_level} · autonomy: {proposal.autonomy_mode}
        </div>
        {proposal.executed_result && (
          <div className="kv" style={{ marginTop: 4 }}>
            result: {JSON.stringify(proposal.executed_result)}
          </div>
        )}
        {error && <div className="inline-error">{error}</div>}
        {editable && (
          <>
            <div className="actions">
              <button className="approve" onClick={approve} disabled={busy}>
                Approve
              </button>
              <button onClick={() => (editing ? setEditing(false) : startEdit())} disabled={busy}>
                {editing ? "Cancel edit" : "Edit"}
              </button>
              <button
                className="reject"
                onClick={() => setRejecting((v) => !v)}
                disabled={busy}
              >
                {rejecting ? "Cancel reject" : "Reject"}
              </button>
            </div>
            {editing && (
              <div className="edit-form">
                {Object.entries(fields).map(([key, draft]) => (
                  <div className="field-row" key={key}>
                    <label>{key}</label>
                    {draft.isJson || draft.value.length > 60 ? (
                      <textarea rows={draft.isJson ? 5 : 2} value={draft.value} onChange={(e) => setFieldValue(key, e.target.value)} />
                    ) : (
                      <input type="text" value={draft.value} onChange={(e) => setFieldValue(key, e.target.value)} />
                    )}
                  </div>
                ))}
                <div style={{ marginTop: 6 }}>
                  <button onClick={saveEdit} disabled={busy}>
                    Save edit
                  </button>
                </div>
              </div>
            )}
            {rejecting && (
              <div className="edit-form">
                <label>Reason for rejecting (optional)</label>
                <textarea rows={2} value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} />
                <div className="actions" style={{ marginTop: 6 }}>
                  <button className="reject" onClick={confirmReject} disabled={busy}>
                    Confirm reject
                  </button>
                  <button onClick={() => setRejecting(false)} disabled={busy}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
