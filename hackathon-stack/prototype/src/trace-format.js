// Renders a stored incident trace (store.getTrace) as a compact, [seq N]-tagged text block that
// postmortem.js and qa.js both feed back to the LLM as the ONLY source of truth for their answers.
// Shared in one place so "what the model is allowed to know" is defined once, not reimplemented
// slightly differently in two files.

const MAX_CHARS = 12000;

function lineFor(e) {
  switch (e.type) {
    case "detected":
      return (
        `[seq ${e.seq}] detected — service=${e.signal.service} signal=${e.signal.signal_type} ` +
        `value=${e.signal.current_value} baseline_mean=${e.signal.baseline_mean} ` +
        `baseline_stddev=${e.signal.baseline_stddev} z=${e.signal.z_score} reason=${e.signal.reason}`
      );
    case "status_change":
      return `[seq ${e.seq}] status_change — ${e.from} -> ${e.to}`;
    case "tool_call":
      return `[seq ${e.seq}] tool_call — turn=${e.turn} tool=${e.tool} input=${JSON.stringify(e.input)} output=${e.output_summary}`;
    case "assistant_text":
      return `[seq ${e.seq}] assistant_text — ${e.text}`;
    case "hypothesis":
      return (
        `[seq ${e.seq}] hypothesis — turn=${e.turn} confidence=${e.confidence} ` +
        `headline="${e.headline}" root_cause="${e.root_cause}" ` +
        `contradicts_previous=${!!e.contradicts_previous_hypothesis}` +
        (e.revision_note ? ` revision_note="${e.revision_note}"` : "")
      );
    case "proposal_created":
      return `[seq ${e.seq}] proposal_created — id=${e.proposal.id} type=${e.proposal.action_type} risk=${e.proposal.risk_level}`;
    case "proposal_edited":
    case "proposal_approved":
    case "proposal_rejected":
    case "action_executed":
      return `[seq ${e.seq}] ${e.type} — proposal_id=${e.proposal_id} patch=${JSON.stringify(e.patch)}`;
    case "recovery_check":
      return `[seq ${e.seq}] recovery_check — status=${e.status} current_value=${e.signal_recheck && e.signal_recheck.current_value}`;
    case "postmortem_generated":
      return `[seq ${e.seq}] postmortem_generated — path=${e.path}`;
    default:
      return `[seq ${e.seq}] ${e.type}`;
  }
}

function summarizeTraceForPrompt(trace) {
  const lines = trace.map(lineFor);
  let text = lines.join("\n");
  if (text.length > MAX_CHARS) {
    // Keep the earliest (detection) and the most recent context — the middle is what's least
    // likely to matter for "why didn't you check X" style questions about the investigation's
    // start, or "did it recover" questions about its end.
    const head = lines.slice(0, 15).join("\n");
    const tail = lines.slice(-60).join("\n");
    text = `${head}\n…(trace truncated for length)…\n${tail}`;
  }
  return text;
}

module.exports = { summarizeTraceForPrompt };
