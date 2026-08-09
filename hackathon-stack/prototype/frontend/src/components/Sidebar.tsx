import type { IncidentSummary } from "../types";
import { Badge } from "./Badge";

// The list of threads the agent opened on its own. There is deliberately no "new thread" button
// anywhere in this component — a row appearing here (and getting the `new` tag) IS the Agency
// signal; a human only ever clicks to open one that already exists.
export function Sidebar({
  incidents,
  selectedId,
  newIds,
  onSelect,
}: {
  incidents: IncidentSummary[];
  selectedId: string | null;
  newIds: Set<string>;
  onSelect: (id: string) => void;
}) {
  if (incidents.length === 0) {
    return (
      <div className="sidebar">
        <div className="empty">
          <img className="mascot" src="/mascot/mascot-stand.png" alt="" width={80} />
          No threads yet.
        </div>
      </div>
    );
  }

  return (
    <div className="sidebar">
      {incidents.map((i) => (
        <div
          key={i.id}
          className={i.id === selectedId ? "thread-row selected" : "thread-row"}
          onClick={() => onSelect(i.id)}
        >
          <div className="top-line">
            <span className="service">{i.service || "unknown"}</span>
            {newIds.has(i.id) && <span className="new-tag">new</span>}
          </div>
          <div className="top-line" style={{ marginTop: 3 }}>
            <Badge status={i.status} />
          </div>
          <div className="snippet">{i.headline || "investigating…"}</div>
        </div>
      ))}
    </div>
  );
}
