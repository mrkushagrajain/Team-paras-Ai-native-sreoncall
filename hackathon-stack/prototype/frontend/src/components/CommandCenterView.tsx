import { useEffect, useRef, useState } from "react";
import type { ActivatedSignalEvent, CommandCenterData, CorrelationGroup, IncidentSummary } from "../types";
import { api } from "../api";
import { Badge } from "./Badge";

const POLL_MS = 4000; // same cadence App.tsx's own incident poll already uses

function describeActivatedSignal(ev: ActivatedSignalEvent): string {
  const s = ev.activated_signal as Record<string, unknown> | undefined;
  if (!s) return "activated signal";
  const service = String(s.service || "?");
  const signalType = String(s.signal_type || "?");
  const kind = typeof s.baseline_mean === "number" ? "frozen threshold" : "adaptive (new signal type)";
  return `${service} / ${signalType} — ${kind}`;
}

function GroupHeadline({ group }: { group: CorrelationGroup }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="cc-group">
      <div className="line2">{group.shared_cause_summary}</div>
      {group.cited_evidence.length > 0 && (
        <details open={open} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
          <summary>{open ? "hide" : "show"} cited evidence ({group.cited_evidence.length})</summary>
          <div className="details-body">
            {group.cited_evidence.map((e, i) => (
              <div className="evidence" key={i}>
                · {e}
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

function IncidentRow({ incident, onOpen }: { incident: IncidentSummary; onOpen: (id: string) => void }) {
  return (
    <div className="cc-row" onClick={() => onOpen(incident.id)}>
      <div className="cc-row-main">
        <div>
          <strong>{incident.service}</strong> <span className="kv">{incident.id}</span>
        </div>
        {incident.headline && <div className="cc-row-headline">{incident.headline}</div>}
      </div>
      <Badge status={incident.status} />
    </div>
  );
}

export function CommandCenterView({
  onOpenIncident,
  onOpenTopology,
}: {
  onOpenIncident: (id: string) => void;
  onOpenTopology: () => void;
}) {
  const [data, setData] = useState<CommandCenterData | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    async function load() {
      try {
        const d = await api.getCommandCenter();
        if (alive.current) setData(d);
      } catch {
        // keep whatever was last shown rather than blanking the page on a transient fetch error
      }
    }
    load();
    const id = setInterval(load, POLL_MS);
    return () => {
      alive.current = false;
      clearInterval(id);
    };
  }, []);

  if (!data) return <div className="empty">Loading command center…</div>;

  const { correlation, open_incidents, awaiting_approval_count, recently_activated_signals, topology_summary } = data;
  const sortedIncidents = [...open_incidents].sort((a, b) => {
    if (a.status === "awaiting_approval" && b.status !== "awaiting_approval") return -1;
    if (b.status === "awaiting_approval" && a.status !== "awaiting_approval") return 1;
    return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
  });

  const groups = correlation?.groups || [];

  return (
    <div className="cc-view">
      {/* Progressive disclosure: 2-3 line headline first, everything else is expandable/below. */}
      <div className="cc-headline">
        <div className="line1">
          {open_incidents.length} open · {awaiting_approval_count} awaiting you
        </div>
        {groups.length > 0 ? (
          groups.map((g, i) => <GroupHeadline key={i} group={g} />)
        ) : correlation?.independent_note ? (
          <div className="line2 independent">{correlation.independent_note}</div>
        ) : (
          <div className="line2 independent">
            {open_incidents.length < 2
              ? "Not enough concurrently open incidents to correlate yet."
              : "Correlation hasn't run yet for the current open set — check back shortly."}
          </div>
        )}
        {correlation && (
          <div className="stale">correlation last computed {new Date(correlation.generated_at).toLocaleTimeString()}</div>
        )}
      </div>

      <div className="cc-section">
        <h3>Open incidents ({sortedIncidents.length})</h3>
        {sortedIncidents.length === 0 && (
          <div className="empty">
            <img className="mascot" src="/mascot/mascot-happy.png" alt="" width={70} />
            Nothing open right now.
          </div>
        )}
        {sortedIncidents.map((i) => (
          <IncidentRow key={i.id} incident={i} onOpen={onOpenIncident} />
        ))}
      </div>

      <div className="cc-section">
        <h3>Recently agent-activated learned signals</h3>
        {recently_activated_signals.length === 0 && (
          <div className="empty">None yet — these appear once a human promotes an agent proposal via activate-alert-rule.js.</div>
        )}
        {recently_activated_signals.map((ev, i) => (
          <div className="cc-signal-row" key={i}>
            <div>{describeActivatedSignal(ev)}</div>
            <div className="kv">
              from {ev.incident_id} · {new Date(ev.ts).toLocaleString()}
            </div>
          </div>
        ))}
      </div>

      <div className="cc-section">
        <h3>Topology</h3>
        <div className="cc-tile" onClick={onOpenTopology}>
          <span>{topology_summary.node_count} services tracked</span>
          <span className={topology_summary.unhealthy_count > 0 ? "unhealthy" : "healthy"}>
            {topology_summary.unhealthy_count > 0
              ? `${topology_summary.unhealthy_count} unhealthy — open the Topology tab`
              : "all nominal"}
          </span>
        </div>
      </div>
    </div>
  );
}
