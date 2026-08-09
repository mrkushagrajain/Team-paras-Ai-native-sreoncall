import { useState } from "react";
import type { Proposal } from "../types";
import { api } from "../api";

// Ownership without recklessness, rendered inline in the chat flow instead of a separate
// form/panel — see actions.js: approve always executes current_payload (never silently reverts
// to the original draft), and editing appends a diffed history entry server-side.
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
  const [draft, setDraft] = useState(() => JSON.stringify(proposal.current_payload, null, 2));
  const [busy, setBusy] = useState(false);
  const editable = proposal.status === "pending" || proposal.status === "edited";

  async function saveEdit() {
    let payload: unknown;
    try {
      payload = JSON.parse(draft);
    } catch (err) {
      alert("Invalid JSON: " + (err as Error).message);
      return;
    }
    setBusy(true);
    try {
      await api.editProposal(incidentId, proposal.id, payload, "edited via dashboard");
      setEditing(false);
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  async function approve() {
    setBusy(true);
    try {
      await api.approveProposal(incidentId, proposal.id);
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  async function reject() {
    const note = window.prompt("Reason for rejecting (optional):") || "";
    setBusy(true);
    try {
      await api.rejectProposal(incidentId, proposal.id, note);
      onChanged();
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
        {editable && (
          <>
            <div className="actions">
              <button className="approve" onClick={approve} disabled={busy}>
                Approve
              </button>
              <button onClick={() => setEditing((v) => !v)} disabled={busy}>
                Edit
              </button>
              <button className="reject" onClick={reject} disabled={busy}>
                Reject
              </button>
            </div>
            {editing && (
              <div className="edit-form">
                <textarea rows={4} value={draft} onChange={(e) => setDraft(e.target.value)} />
                <div style={{ marginTop: 6 }}>
                  <button onClick={saveEdit} disabled={busy}>
                    Save edit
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
