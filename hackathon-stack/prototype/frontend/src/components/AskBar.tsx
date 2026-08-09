import { useState } from "react";
import { api } from "../api";

// A follow-up is just another turn in the same thread, answered by qa.js from the exact same
// stored trace as everything else — not a separate canned Q&A path. onAsked() triggers a
// re-fetch of the thread so the persisted Q&A pair (written by qa.js as an assistant_text event)
// shows up as real bubbles, same mechanism as every other event.
export function AskBar({ incidentId, onAsked }: { incidentId: string; onAsked: () => void }) {
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const q = question.trim();
    if (!q || busy) return;
    setBusy(true);
    setError(null);
    setQuestion("");
    try {
      await api.ask(incidentId, q);
      onAsked();
    } catch (err) {
      setError("Ask failed: " + (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ask-bar-wrap">
      {error && <div className="inline-error">{error}</div>}
      <div className="ask-bar">
        <input
          className="ask-input"
          type="text"
          placeholder='Ask this thread a follow-up, e.g. "why didn&#39;t you check cart first?"'
          value={question}
          disabled={busy}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
        />
        <button onClick={submit} disabled={busy}>
          {busy ? "Asking…" : "Ask"}
        </button>
      </div>
    </div>
  );
}
