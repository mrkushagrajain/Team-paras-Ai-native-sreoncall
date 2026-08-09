import type { IncidentHead, IncidentSummary, TraceEvent } from "./types";

async function request<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch("/api" + path, opts);
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<T>;
}

export const api = {
  listIncidents: () => request<IncidentSummary[]>("/incidents"),
  getHead: (id: string) => request<IncidentHead>(`/incidents/${id}`),
  getTrace: (id: string) => request<TraceEvent[]>(`/incidents/${id}/trace`),

  editProposal: (incidentId: string, proposalId: string, payload: unknown, note?: string) =>
    request(`/incidents/${incidentId}/proposals/${proposalId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ payload, note }),
    }),

  approveProposal: (incidentId: string, proposalId: string) =>
    request(`/incidents/${incidentId}/proposals/${proposalId}/approve`, { method: "POST" }),

  rejectProposal: (incidentId: string, proposalId: string, note?: string) =>
    request(`/incidents/${incidentId}/proposals/${proposalId}/reject`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ note }),
    }),

  ask: (incidentId: string, question: string) =>
    request<{ answer: string }>(`/incidents/${incidentId}/ask`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question }),
    }),
};
