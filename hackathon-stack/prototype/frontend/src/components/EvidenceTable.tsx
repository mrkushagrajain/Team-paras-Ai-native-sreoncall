import type { Evidence } from "../types";

// The literal thing Auditability rests on: every hypothesis bubble expands into this table, and
// every row here is a real tool call's output_summary from the trace, not prose describing one.
export function EvidenceTable({ evidence }: { evidence: Evidence[] }) {
  if (!evidence || evidence.length === 0) return <p className="kv">No evidence recorded.</p>;
  return (
    <table>
      <tbody>
        <tr>
          <th>Source</th>
          <th>Claim</th>
          <th>Query / selector</th>
          <th>Observed</th>
        </tr>
        {evidence.map((e, i) => (
          <tr key={i}>
            <td>{e.source}</td>
            <td>{e.claim}</td>
            <td>{e.query_or_selector}</td>
            <td>{e.observed_value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
