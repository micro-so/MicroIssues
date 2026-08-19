// Thin client-side fetch wrappers around our /api routes.
import type { Issue, IssueDraftInput } from "./types";

async function json<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as any)?.error ?? `Request failed (${res.status})`);
  return data as T;
}

export async function fetchIssues(): Promise<Issue[]> {
  const data = await json<{ issues: Issue[] }>(await fetch("/api/issues"));
  return data.issues;
}

export async function fetchIssue(
  id: string,
): Promise<{ issue: Issue; children: Issue[] }> {
  const data = await json<{ issue: Issue; children?: Issue[] }>(
    await fetch(`/api/issues/${id}?children=1`),
  );
  return { issue: data.issue, children: data.children ?? [] };
}

export async function createIssue(input: IssueDraftInput): Promise<Issue> {
  const data = await json<{ issue: Issue }>(
    await fetch("/api/issues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
  return data.issue;
}

export async function updateIssue(
  id: string,
  patch: Partial<IssueDraftInput>,
): Promise<Issue> {
  const data = await json<{ issue: Issue }>(
    await fetch(`/api/issues/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }),
  );
  return data.issue;
}

export async function deleteIssue(id: string): Promise<void> {
  await json(await fetch(`/api/issues/${id}`, { method: "DELETE" }));
}

export async function fetchLabels(): Promise<string[]> {
  const data = await json<{ labels: string[] }>(await fetch("/api/labels"));
  return data.labels;
}

export type RealtimeTicket = {
  ticket: string;
  expires_in: number;
  ws_url: string | null;
};

export async function fetchRealtimeTicket(): Promise<RealtimeTicket> {
  return json<RealtimeTicket>(
    await fetch("/api/realtime/ticket", { method: "POST" }),
  );
}
