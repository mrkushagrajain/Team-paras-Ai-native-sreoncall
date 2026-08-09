function badgeLabel(status: string) {
  return status === "awaiting_approval" ? "AWAITING YOU" : status.replace(/_/g, " ").toUpperCase();
}

export function Badge({ status }: { status: string }) {
  return <span className={`badge ${status}`}>{badgeLabel(status)}</span>;
}
