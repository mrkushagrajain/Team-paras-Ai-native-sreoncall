// Thin wrapper around OpenAI's Chat Completions API (tool/function calling).
// This is the ONLY file that talks to an LLM provider — swapping providers later means
// editing this file alone, nothing else in the prototype imports a provider SDK directly.
//
// Team's own dev workflow used Claude to build this; the shipped prototype's actual reasoning
// calls (detection→RCA→proposal, postmortems, Q&A) go through here to OpenAI, per team decision.

const OPENAI_BASE_URL = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-4o";

function requireApiKey() {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    throw new Error(
      "OPENAI_API_KEY is blank in .env. The RCA loop, postmortem generation, and Q&A all " +
        "need it to make actual reasoning calls — this isn't optional plumbing, it's the " +
        "mechanism the whole prototype runs on. Paste your team's key into .env and retry."
    );
  }
  return key;
}

// Converts our tool definitions ({name, description, parameters}) into OpenAI's function-tool
// wire format. Kept as a pure mapping step so callers describe tools once, plainly.
function toOpenAiTools(tools) {
  if (!tools || tools.length === 0) return undefined;
  return tools.map((t) => ({
    type: "function",
    function: {
      name: t.name,
      description: t.description,
      parameters: t.parameters,
    },
  }));
}

/**
 * chatWithTools — one turn of a tool-calling conversation.
 *
 * @param {Object} opts
 * @param {string} opts.system - system prompt (framing + hard boundaries)
 * @param {Array}  opts.messages - prior turns, OpenAI message-shape ({role, content, tool_calls?, tool_call_id?})
 * @param {Array}  opts.tools - our tool defs [{name, description, parameters}]
 * @param {string|{name:string}} [opts.toolChoice] - "auto" (default), "none", or {name} to force a specific tool
 * @returns {Promise<{content: string|null, tool_calls: Array<{id, name, arguments}>}>}
 */
async function chatWithTools({ system, messages, tools, toolChoice = "auto" }) {
  const apiKey = requireApiKey();

  let tool_choice = toolChoice;
  if (toolChoice && typeof toolChoice === "object" && toolChoice.name) {
    tool_choice = { type: "function", function: { name: toolChoice.name } };
  }

  const body = {
    model: OPENAI_MODEL,
    messages: [{ role: "system", content: system }, ...messages],
    tools: toOpenAiTools(tools),
    tool_choice: tools && tools.length ? tool_choice : undefined,
  };

  const res = await fetch(`${OPENAI_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OpenAI chat completion failed: ${res.status} ${text}`);
  }

  const json = await res.json();
  const choice = json.choices && json.choices[0];
  if (!choice) throw new Error(`OpenAI response had no choices: ${JSON.stringify(json)}`);

  const msg = choice.message || {};
  const tool_calls = (msg.tool_calls || []).map((tc) => {
    let parsedArgs = {};
    try {
      parsedArgs = JSON.parse(tc.function.arguments || "{}");
    } catch (err) {
      parsedArgs = { _parse_error: String(err), _raw: tc.function.arguments };
    }
    return { id: tc.id, name: tc.function.name, arguments: parsedArgs };
  });

  return { content: msg.content ?? null, tool_calls, raw_message: msg };
}

module.exports = { chatWithTools, OPENAI_MODEL };
