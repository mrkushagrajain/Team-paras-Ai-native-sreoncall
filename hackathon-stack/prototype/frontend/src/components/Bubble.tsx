import type { ReactNode } from "react";

// A "row" is one turn in the thread: an agent bubble (left) or a human bubble (right, e.g. the
// question half of a Q&A pair). `note` dims a bubble slightly for lower-signal entries (raw tool
// calls, status footnotes) so the headline hypothesis/proposal bubbles read as the main thread.
export function AgentRow({
  children,
  note,
  time,
}: {
  children: ReactNode;
  note?: boolean;
  time?: string;
}) {
  return (
    <div className="row">
      <div className={note ? "bubble note" : "bubble"}>
        <div className="headline">{children}</div>
        {time && <div className="meta">{time}</div>}
      </div>
    </div>
  );
}

export function HumanRow({ children, time }: { children: ReactNode; time?: string }) {
  return (
    <div className="row human">
      <div className="bubble">
        <div className="headline">{children}</div>
        {time && <div className="meta">{time}</div>}
      </div>
    </div>
  );
}

// Slim centered divider for status transitions (investigating/monitoring/resolved/stalled) —
// these aren't things anyone "said," so a full chat bubble would overstate them.
export function Divider({ children, tone }: { children: ReactNode; tone?: "resolved" | "stalled" }) {
  return (
    <div className="divider">
      <span className={tone ? `pill ${tone}` : "pill"}>{children}</span>
    </div>
  );
}
