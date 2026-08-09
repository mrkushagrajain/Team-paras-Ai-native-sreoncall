import { useCallback, useEffect, useRef, useState } from "react";
import type { IncidentSummary } from "./types";
import { api } from "./api";
import { Sidebar } from "./components/Sidebar";
import { ThreadView } from "./components/ThreadView";

export function App() {
  const [incidents, setIncidents] = useState<IncidentSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const knownIds = useRef<Set<string>>(new Set());
  const firstLoad = useRef(true);

  const refresh = useCallback(async () => {
    const list = await api.listIncidents();
    // A row entering this list unprompted — never from a "new chat" button — IS the Agency
    // signal this UI exists to surface.
    const fresh = list.filter((i) => !knownIds.current.has(i.id));
    if (fresh.length && !firstLoad.current) {
      setNewIds((prev) => {
        const next = new Set(prev);
        fresh.forEach((i) => next.add(i.id));
        return next;
      });
    }
    list.forEach((i) => knownIds.current.add(i.id));
    setIncidents(list);
    if (firstLoad.current && list.length) {
      setSelectedId(list[0].id);
    }
    firstLoad.current = false;
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 4000);
    return () => clearInterval(id);
  }, [refresh]);

  function selectThread(id: string) {
    setSelectedId(id);
    setNewIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }

  const open = incidents.filter((i) => i.status !== "resolved" && i.status !== "closed").length;
  const awaiting = incidents.filter((i) => i.status === "awaiting_approval").length;

  return (
    <div className="app">
      <header>
        <div className="brand">
          <span className="dot">●</span> SREonCall — live
        </div>
        <div className="counts">
          {open} open · {awaiting} awaiting you
        </div>
      </header>
      <main>
        <Sidebar incidents={incidents} selectedId={selectedId} newIds={newIds} onSelect={selectThread} />
        <div className="chat-col">
          {selectedId ? (
            <ThreadView key={selectedId} incidentId={selectedId} />
          ) : (
            <div className="empty">No incident selected yet — the agent opens threads here on its own.</div>
          )}
        </div>
      </main>
    </div>
  );
}
