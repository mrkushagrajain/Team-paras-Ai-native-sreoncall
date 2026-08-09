import { useEffect, useMemo, useState } from "react";
import type { TopologyEdge, TopologyNode, TopologySnapshot } from "../types";
import { api } from "../api";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";

const HEALTH_COLOR: Record<string, string> = {
  critical: "var(--red)",
  recovering: "var(--amber)",
  nominal: "var(--green)",
};

const REFRESH_MS = 60000; // matches config/detection.json's topology_refresh_ms on the backend

interface Pos {
  x: number;
  y: number;
}

// Deterministic layered layout: a node's column is 1 + the max column of any service the sampled
// edges show actually calling it (0 if nothing calls it). No hand-placed coordinates and no
// graph-physics dependency — purely a function of the real edges topology.js produced.
function layoutGraph(nodes: TopologyNode[], edges: TopologyEdge[]) {
  const ids = nodes.map((n) => n.id);
  const incomingBy = new Map<string, string[]>();
  ids.forEach((id) => incomingBy.set(id, []));
  edges.forEach((e) => {
    if (incomingBy.has(e.to)) incomingBy.get(e.to)!.push(e.from);
  });

  const layer = new Map<string, number>();
  const resolving = new Set<string>();
  function layerOf(id: string): number {
    if (layer.has(id)) return layer.get(id)!;
    if (resolving.has(id)) return 0; // cycle guard: break the loop rather than recursing forever
    resolving.add(id);
    const preds = (incomingBy.get(id) || []).filter((p) => p !== id);
    const l = preds.length === 0 ? 0 : Math.max(...preds.map(layerOf)) + 1;
    resolving.delete(id);
    layer.set(id, l);
    return l;
  }
  ids.forEach(layerOf);

  const byLayer = new Map<number, string[]>();
  ids.forEach((id) => {
    const l = layer.get(id)!;
    if (!byLayer.has(l)) byLayer.set(l, []);
    byLayer.get(l)!.push(id);
  });
  [...byLayer.values()].forEach((col) => col.sort());

  const colWidth = 190;
  const rowHeight = 74;
  const positions = new Map<string, Pos>();
  let maxCol = 0;
  let maxRows = 1;
  byLayer.forEach((col, l) => {
    maxCol = Math.max(maxCol, l);
    maxRows = Math.max(maxRows, col.length);
    col.forEach((id, i) => positions.set(id, { x: l * colWidth + 90, y: i * rowHeight + 50 }));
  });

  return { positions, width: (maxCol + 1) * colWidth + 90, height: maxRows * rowHeight + 40 };
}

type Hover = { x: number; y: number } & ({ kind: "node"; data: TopologyNode } | { kind: "edge"; data: TopologyEdge });

// Independently re-walks one raw OTLP trace the same way src/topology.js's edgesFromTrace does —
// so clicking a cited sample_trace_id proves the edge from a fresh fetch, not just trusts a string.
function reconstructEdges(body: { batches?: unknown[] }): { from: string; to: string; span: string }[] {
  const spanById: Record<string, { name?: string; parentSpanId?: string }> = {};
  const serviceBySpanId: Record<string, string | null> = {};
  for (const batch of (body.batches || []) as Array<Record<string, unknown>>) {
    const attrs = ((batch.resource as Record<string, unknown> | undefined)?.attributes || []) as Array<Record<string, unknown>>;
    const svcAttr = attrs.find((a) => a.key === "service.name");
    const svc = ((svcAttr?.value as Record<string, unknown> | undefined)?.stringValue as string | undefined) || null;
    for (const scopeSpan of (batch.scopeSpans || []) as Array<Record<string, unknown>>) {
      for (const span of (scopeSpan.spans || []) as Array<Record<string, unknown>>) {
        const id = span.spanId as string;
        spanById[id] = { name: span.name as string | undefined, parentSpanId: span.parentSpanId as string | undefined };
        serviceBySpanId[id] = svc;
      }
    }
  }
  const edges: { from: string; to: string; span: string }[] = [];
  for (const id of Object.keys(spanById)) {
    const span = spanById[id];
    if (!span.parentSpanId) continue;
    const parentSvc = serviceBySpanId[span.parentSpanId];
    const childSvc = serviceBySpanId[id];
    if (parentSvc && childSvc && parentSvc !== childSvc) {
      edges.push({ from: parentSvc, to: childSvc, span: span.name || "" });
    }
  }
  return edges;
}

function TraceModal({
  traceId,
  onClose,
}: {
  traceId: string | null;
  onClose: () => void;
}) {
  const [state, setState] = useState<{ edges: ReturnType<typeof reconstructEdges>; error: string | null } | null>(null);

  useEffect(() => {
    if (!traceId) {
      setState(null);
      return;
    }
    let alive = true;
    api
      .getTraceRaw(traceId)
      .then((body) => alive && setState({ edges: reconstructEdges(body), error: null }))
      .catch((err) => alive && setState({ edges: [], error: String(err) }));
    return () => {
      alive = false;
    };
  }, [traceId]);

  return (
    <Dialog open={!!traceId} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Trace {traceId}</DialogTitle>
        </DialogHeader>
        {!state && <div className="empty">Fetching trace…</div>}
        {state?.error && <div className="empty">Failed to re-fetch trace: {state.error}</div>}
        {state && !state.error && (
          <div className="trace-chain">
            {state.edges.length === 0 && <div className="kv">No cross-service span parent/child pairs found in this trace.</div>}
            {state.edges.map((e, i) => (
              <div className="hop" key={i}>
                <strong>{e.from}</strong> → <strong>{e.to}</strong> <span className="kv">({e.span})</span>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function NodeTooltipBody({ node, onOpenIncident }: { node: TopologyNode; onOpenIncident: (id: string) => void }) {
  return (
    <>
      <div className="tt-title">{node.id}</div>
      <div>health: {node.health}</div>
      {node.on_active_investigation && (
        <div className="tt-overlay">
          {node.on_active_investigation.map((o, i) => (
            <div key={i}>
              implicated in <a onClick={() => onOpenIncident(o.incident_id)}>{o.incident_id}</a>: {o.cited_evidence}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function EdgeTooltipBody({ edge, onOpenTrace }: { edge: TopologyEdge; onOpenTrace: (traceId: string) => void }) {
  return (
    <>
      <div className="tt-title">
        {edge.from} → {edge.to}
      </div>
      <div>
        {edge.call_count} sampled call{edge.call_count === 1 ? "" : "s"} · {edge.sample_span_name}
      </div>
      <div>
        sample trace: <a onClick={() => onOpenTrace(edge.sample_trace_id)}>{edge.sample_trace_id}</a>
      </div>
      {edge.on_active_investigation && edge.on_active_investigation.length > 0 && (
        <div className="tt-overlay">on an active investigation path</div>
      )}
    </>
  );
}

export function TopologyView({ onOpenIncident }: { onOpenIncident: (id: string) => void }) {
  const [snapshot, setSnapshot] = useState<TopologySnapshot | null>(null);
  const [hover, setHover] = useState<Hover | null>(null);
  const [openTraceId, setOpenTraceId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const snap = await api.getTopology();
        if (alive) setSnapshot(snap);
      } catch {
        // leave whatever was last shown rather than blanking it on a transient fetch error
      }
    }
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  const layout = useMemo(() => (snapshot ? layoutGraph(snapshot.nodes, snapshot.edges) : null), [snapshot]);

  if (!snapshot) return <div className="empty">Loading live topology…</div>;
  if (snapshot.nodes.length === 0) {
    return (
      <div className="empty">
        No services discovered yet.
        {snapshot.lastError ? ` (${snapshot.lastError})` : ""}
      </div>
    );
  }

  return (
    <div className="topology-view" onMouseLeave={() => setHover(null)}>
      <div className="topology-header">
        <span>
          {snapshot.nodes.length} services · {snapshot.edges.length} observed call edges
        </span>
        <span className="kv">
          sampled from real Tempo traces · refreshed{" "}
          {snapshot.lastRefreshed ? new Date(snapshot.lastRefreshed).toLocaleTimeString() : "never"}
        </span>
      </div>
      {snapshot.edges.length === 0 && (
        <div className="empty">Services discovered, but no cross-service call edges sampled from Tempo yet.</div>
      )}
      <div className="topology-canvas">
        <svg width={layout!.width} height={layout!.height}>
          <defs>
            <marker id="topo-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="var(--dim)" />
            </marker>
          </defs>
          {snapshot.edges.map((e) => {
            const a = layout!.positions.get(e.from);
            const b = layout!.positions.get(e.to);
            if (!a || !b) return null;
            const active = !!(e.on_active_investigation && e.on_active_investigation.length > 0);
            return (
              <line
                key={`${e.from}->${e.to}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={active ? "var(--amber)" : "var(--border)"}
                strokeWidth={active ? 2.5 : Math.min(1 + Math.log2(e.call_count + 1), 4)}
                markerEnd="url(#topo-arrow)"
                onMouseMove={(ev) => setHover({ x: ev.clientX, y: ev.clientY, kind: "edge", data: e })}
              />
            );
          })}
          {snapshot.nodes.map((n) => {
            const p = layout!.positions.get(n.id);
            if (!p) return null;
            const active = !!(n.on_active_investigation && n.on_active_investigation.length > 0);
            return (
              <g
                key={n.id}
                transform={`translate(${p.x},${p.y})`}
                onMouseMove={(ev) => setHover({ x: ev.clientX, y: ev.clientY, kind: "node", data: n })}
              >
                {active && <circle r={20} fill="none" stroke="var(--amber)" strokeWidth={2} strokeDasharray="3 3" />}
                <circle r={15} fill={HEALTH_COLOR[n.health] || "var(--grey)"} opacity={0.85} />
                <text y={30} textAnchor="middle" fill="var(--text)" fontSize={11}>
                  {n.id}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      {hover && (
        <div className="topo-tooltip" style={{ left: hover.x + 14, top: hover.y + 14 }}>
          {hover.kind === "node" ? (
            <NodeTooltipBody node={hover.data} onOpenIncident={onOpenIncident} />
          ) : (
            <EdgeTooltipBody edge={hover.data} onOpenTrace={setOpenTraceId} />
          )}
        </div>
      )}
      <TraceModal traceId={openTraceId} onClose={() => setOpenTraceId(null)} />
    </div>
  );
}
