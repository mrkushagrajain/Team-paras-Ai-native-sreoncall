// The full postmortem object (postmortem.js's submit_postmortem tool call, cited [seq N] against
// the real trace) used to render as one giant JSON.stringify blob under a <details>. Every field
// here is real — timeline/evidence_citations/follow_ups are exactly what the model returned and
// what's written to remediations/postmortems/<id>.md — this just lays them out as prose/lists/a
// table instead of JSON, same "real fields, minimal markup" rule as EvidenceTable.
export function PostmortemDetail({ pm }: { pm: any }) {
  const timeline = (pm.timeline ?? []) as any[];
  const citations = (pm.evidence_citations ?? []) as any[];
  const followUps = (pm.follow_ups ?? []) as string[];

  return (
    <>
      {typeof pm.detection_to_resolution_seconds === "number" && (
        <div className="kv">detection → resolution: {pm.detection_to_resolution_seconds}s</div>
      )}

      {pm.impact && (
        <div>
          <strong>Impact:</strong> {pm.impact}
        </div>
      )}

      {timeline.length > 0 && (
        <details>
          <summary>timeline ({timeline.length})</summary>
          <table>
            <tbody>
              <tr>
                <th>Seq</th>
                <th>Time</th>
                <th>What happened</th>
              </tr>
              {timeline.map((step, i) => (
                <tr key={i}>
                  <td>{step.seq}</td>
                  <td>{step.ts ? new Date(step.ts).toLocaleTimeString() : ""}</td>
                  <td>{step.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}

      {citations.length > 0 && (
        <details>
          <summary>evidence citations ({citations.length})</summary>
          <ul>
            {citations.map((c, i) => (
              <li key={i}>
                {c.claim} <span className="kv">[seq {c.seq_ref}]</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {followUps.length > 0 && (
        <details>
          <summary>follow-ups ({followUps.length})</summary>
          <ul>
            {followUps.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
