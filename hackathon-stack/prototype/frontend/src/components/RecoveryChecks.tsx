import type { TraceEvent } from "../types";

// detector.js fires a recovery_check on every poll tick while an incident is investigating —
// often several a second, all but the last usually identical ("still_bad", no new information).
// Rendering each as its own bubble was the raw-data problem: a wall of near-duplicate JSON with
// no synthesis. This collapses a whole run into one line (final verdict + how many checks it
// took), same real per-tick evidence, but the volume of "still checking..." isn't mistaken for
// insight — the table underneath is still literal rechecks, just table cells, not JSON.stringify.
export function RecoveryChecks({ events }: { events: TraceEvent[] }) {
  const last = events[events.length - 1];
  const finalStatus = String((last as any).status ?? "unknown");
  const settled = finalStatus === "clean";

  return (
    <details>
      <summary>
        🔁 {events.length} recovery check{events.length === 1 ? "" : "s"} —{" "}
        {settled ? "back within baseline" : "still bad"}
      </summary>
      <table>
        <tbody>
          <tr>
            <th>Time</th>
            <th>Value</th>
            <th>Verdict</th>
          </tr>
          {events.map((e, i) => {
            const recheck = ((e as any).signal_recheck ?? {}) as { current_value?: number | null };
            const value = recheck.current_value;
            return (
              <tr key={i}>
                <td>{new Date(e.ts).toLocaleTimeString()}</td>
                <td>{value === null || value === undefined ? "no data" : String(value)}</td>
                <td>{String((e as any).status ?? "unknown")}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </details>
  );
}
