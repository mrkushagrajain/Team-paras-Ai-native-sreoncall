import { useCallback, useEffect, useRef, useState } from "react";
import type { IncidentSummary } from "./types";
import { api } from "./api";
import { Sidebar } from "./components/Sidebar";
import { ThreadView } from "./components/ThreadView";
import { CommandCenterView } from "./components/CommandCenterView";
import { TopologyView } from "./components/TopologyView";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./components/ui/tabs";
import { TooltipProvider } from "./components/ui/tooltip";

type Tab = "command-center" | "incidents" | "topology";

export function App() {
  const [tab, setTab] = useState<Tab>("command-center");
  const [incidents, setIncidents] = useState<IncidentSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const [connectionLost, setConnectionLost] = useState(false);
  const knownIds = useRef<Set<string>>(new Set());
  const firstLoad = useRef(true);
  const consecutiveFailures = useRef(0);

  const refresh = useCallback(async () => {
    let list: IncidentSummary[];
    try {
      list = await api.listIncidents();
    } catch (err) {
      // A dead API should never look like "nothing new happened" — surface it, don't blank
      // the board or freeze mid-refresh. Two consecutive misses before flagging it so a single
      // dropped poll tick doesn't flash a banner for a non-issue.
      consecutiveFailures.current += 1;
      if (consecutiveFailures.current >= 2) setConnectionLost(true);
      console.error("refresh failed:", err);
      return;
    }
    consecutiveFailures.current = 0;
    setConnectionLost(false);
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

  // Shared by Command Center's incident rows and Topology's investigation-overlay tooltip — both
  // land on the exact same, structurally-unmodified Sidebar+ThreadView flow, just via a different
  // door in.
  function jumpToIncident(id: string) {
    selectThread(id);
    setTab("incidents");
  }

  const open = incidents.filter((i) => i.status !== "resolved" && i.status !== "closed").length;
  const awaiting = incidents.filter((i) => i.status === "awaiting_approval").length;

  return (
    <TooltipProvider>
      <div className="app">
        <header>
          <div className="brand">
            <img className="brand-logo" src="/logo/sreoncall-logo.png" alt="SREonCall" />
            <span className="dot">●</span>
            <span className="sub">live</span>
          </div>
          <div className="counts">
            {connectionLost && <span className="conn-banner">⚠ live updates paused — retrying…</span>}
            {open} open · {awaiting} awaiting you
          </div>
        </header>
        <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="app-tabs">
          <TabsList variant="line" className="app-nav">
            <TabsTrigger value="command-center">Command Center</TabsTrigger>
            <TabsTrigger value="incidents">Incidents</TabsTrigger>
            <TabsTrigger value="topology">Topology</TabsTrigger>
          </TabsList>

          <TabsContent value="command-center" className="app-tab-content">
            <CommandCenterView onOpenIncident={jumpToIncident} onOpenTopology={() => setTab("topology")} />
          </TabsContent>

          <TabsContent value="incidents" className="app-tab-content">
            <main>
              <Sidebar incidents={incidents} selectedId={selectedId} newIds={newIds} onSelect={selectThread} />
              <div className="chat-col">
                {selectedId ? (
                  <ThreadView key={selectedId} incidentId={selectedId} />
                ) : (
                  <div className="empty">
                    <img className="mascot" src="/mascot/mascot-stand.png" alt="" width={100} />
                    No incident selected yet — the agent opens threads here on its own.
                  </div>
                )}
              </div>
            </main>
          </TabsContent>

          <TabsContent value="topology" className="app-tab-content">
            <TopologyView onOpenIncident={jumpToIncident} />
          </TabsContent>
        </Tabs>
      </div>
    </TooltipProvider>
  );
}
