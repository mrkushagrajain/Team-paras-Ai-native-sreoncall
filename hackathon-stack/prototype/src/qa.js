// Answers judge follow-ups ("why didn't you check cart first?") the honest way: feed the
// incident's full stored trace + the question as one fresh turn, no new tool calls, instructed
// to cite [seq N] lines and to say "I didn't check that because..." when that's the truth
// rather than fabricate a check that never happened. Same data as the RCA loop and the
// postmortem — not a separate canned answer path.

const store = require("./store");
const llm = require("./llm-client");
const { summarizeTraceForPrompt } = require("./trace-format");

const SYSTEM =
  "You answer follow-up questions about an incident you already investigated, using only the " +
  "trace provided. Cite the [seq N] line(s) that back your answer. If the honest answer is " +
  '"I didn\'t check that because <reason>" or "the evidence doesn\'t show that", say exactly ' +
  "that — do not fabricate a check that didn't happen, and do not claim more confidence than " +
  "the trace supports.";

async function ask(incidentId, question) {
  const head = store.getHead(incidentId);
  if (!head) throw new Error(`No such incident ${incidentId}`);
  const trace = store.getTrace(incidentId);
  const traceSummary = summarizeTraceForPrompt(trace);

  const userMsg =
    `Incident ${incidentId} (service ${head.service}, status ${head.status}).\n\n` +
    `Full trace:\n${traceSummary}\n\n` +
    `Follow-up question: ${question}`;

  const { content } = await llm.chatWithTools({
    system: SYSTEM,
    messages: [{ role: "user", content: userMsg }],
    tools: [],
  });

  store.appendEvent(incidentId, {
    type: "assistant_text",
    turn: -1,
    text: `Q: ${question}\nA: ${content}`,
  });

  return content;
}

module.exports = { ask };
