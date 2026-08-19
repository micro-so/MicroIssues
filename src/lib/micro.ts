import "server-only";
import Micro from "@micro-so/sdk";
import {
  type Issue,
  type Person,
  type PriorityId,
  type StatusId,
  normalizePriority,
  priorityMeta,
  resolveStatus,
  statusSlug,
} from "./types";

// Single shared server-side client. Keys never reach the browser; the UI only
// talks to our own /api routes. API key is read from MICRO_API_KEY.
let client: Micro | null = null;
function getClient(): Micro {
  if (!client) {
    if (!process.env.MICRO_TEAM_ID) {
      throw new Error("MICRO_TEAM_ID is not set. Add it to .env.local.");
    }
    client = new Micro({ teamID: process.env.MICRO_TEAM_ID, maxRetries: 1 });
  }
  return client;
}

const actions = () => getClient().prism.objects.actions;

// --- Metadata cache -------------------------------------------------------
// The `status`/`priority` fields are select_str. Reads (query) return the
// option UUID; we map UUID -> slug/group via metadata to normalize into our
// clean workflow groups. Cached for the process lifetime.
type StatusOpt = { slug: string; group: string | null };
type Meta = {
  status: Map<string, StatusOpt>;
  priority: Map<string, string>;
  labels: string[];
};
let metaCache: Meta | null = null;

async function loadMeta(): Promise<Meta> {
  if (metaCache) return metaCache;
  const md: any = await getClient().prism.properties.list("action");
  const fields: any = md.action ?? {};
  const list = Object.values(fields) as any[];
  const statusField = list.find((f) => f.slug === "status");
  const priorityField = list.find((f) => f.slug === "priority");
  const labelField = list.find((f) => f.slug === "labels");

  const status = new Map<string, StatusOpt>();
  for (const o of statusField?.options ?? []) {
    status.set(o.id, { slug: o.slug, group: o.option_group ?? null });
  }
  const priority = new Map<string, string>();
  for (const o of priorityField?.options ?? []) priority.set(o.id, o.slug);

  const labels: string[] = (labelField?.options ?? [])
    .map((o: any) => o.slug)
    .filter(Boolean);

  metaCache = { status, priority, labels };
  return metaCache;
}

// Reset the cached metadata (e.g. after creating a new label option).
export function invalidateMeta(): void {
  metaCache = null;
}

// Micro rows return values under `properties` (query/get) or `default` (create/update).
function rowValues(row: any): Record<string, any> {
  return row?.properties ?? row?.default ?? {};
}

// Ref fields (assignee) can come back as a display string, an object, or an id.
function toPerson(raw: any): Person | null {
  if (!raw) return null;
  if (typeof raw === "string") {
    return { id: raw, name: raw, avatarUrl: null };
  }
  if (typeof raw === "object") {
    const name =
      raw.name ?? raw.full_name ?? raw.display_name ?? raw.email ?? "Unknown";
    return {
      id: raw.id ?? raw.account_id ?? name,
      name,
      avatarUrl: raw.avatar_url ?? raw.avatar ?? raw.image ?? null,
    };
  }
  return null;
}

// Micro stores rich text as encoded `description` + rendered `description_html`.
// Prefer readable HTML (stripped to text); ignore the encoded blob.
function looksEncoded(s: string): boolean {
  const t = s.trim();
  if (!t) return true;
  // Base64-ish blob: long, no spaces, mostly base64 alphabet.
  return t.length > 24 && !/\s/.test(t) && /^[A-Za-z0-9+/=]+$/.test(t);
}

function htmlToText(html: string): string {
  return html
    .replace(/<\/(p|h[1-6]|li|div|br)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Convert plain-text edits back into simple HTML paragraphs for Micro.
function textToHtml(text: string): string {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return text
    .split(/\n{2,}/)
    .map((para) => `<p>${esc(para).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

function toDescription(v: Record<string, any>): string {
  if (typeof v.description_html === "string" && v.description_html.trim()) {
    return htmlToText(v.description_html);
  }
  if (typeof v.description === "string" && !looksEncoded(v.description)) {
    return v.description;
  }
  return "";
}

function toLabels(raw: any): string[] {
  if (Array.isArray(raw)) return raw.filter((l) => typeof l === "string");
  if (typeof raw === "string" && raw) return [raw];
  return [];
}

function firstRefId(raw: any): string | null {
  if (!raw) return null;
  const item = Array.isArray(raw) ? raw[0] : raw;
  if (!item) return null;
  if (typeof item === "string") return item;
  if (typeof item === "object") return item.id ?? null;
  return null;
}

function refCount(raw: any): number {
  if (Array.isArray(raw)) return raw.length;
  return 0;
}

function toIssue(row: any, meta: Meta): Issue {
  const v = rowValues(row);
  // status may arrive as an option UUID (query) or a slug (api-written get).
  const statusOpt = meta.status.get(v.status);
  const status = statusOpt
    ? resolveStatus(statusOpt.slug, statusOpt.group)
    : resolveStatus(typeof v.status === "string" ? v.status : null, null);
  // priority may be a UUID or slug too.
  const prioritySlug = meta.priority.get(v.priority) ?? v.priority;
  return {
    id: row.id,
    title: v.title ?? "Untitled",
    description: toDescription(v),
    status,
    priority: normalizePriority(prioritySlug),
    assignee: toPerson(v.assignee),
    labels: toLabels(v.labels),
    due: v.due ?? null,
    createdAt: v.created_at ?? null,
    updatedAt: v.last_updated_at ?? null,
    parentId: firstRefId(v.parent_task),
    commentCount: refCount(v.comments),
  };
}

const SELECT = [
  "title",
  "description",
  "description_html",
  "status",
  "priority",
  "assignee",
  "labels",
  "due",
  "created_at",
  "last_updated_at",
  "parent_task",
  "comments",
];

// The API caps `limit` at 50, so page through with the cursor.
export async function listIssues(limitPages = 4): Promise<Issue[]> {
  const meta = await loadMeta();
  const all: any[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < limitPages; page++) {
    const res: any = await actions().query({
      query: {
        select: SELECT,
        sort: [{ last_updated_at: "desc" }],
        limit: 50,
        ...(cursor ? { cursor } : {}),
      },
    });
    const rows: any[] = res?.data ?? res ?? [];
    all.push(...rows);
    cursor = res?.next_cursor ?? undefined;
    if (!res?.has_more || !cursor) break;
  }
  return all.map((r) => toIssue(r, meta));
}

export async function getIssue(id: string): Promise<Issue> {
  const meta = await loadMeta();
  const row = await actions().get(id);
  return toIssue(row, meta);
}

export async function listLabels(): Promise<string[]> {
  const meta = await loadMeta();
  return meta.labels;
}

export async function getChildren(parentId: string): Promise<Issue[]> {
  const all = await listIssues();
  return all.filter((i) => i.parentId === parentId);
}

export type IssueInput = {
  title: string;
  description?: string;
  status?: StatusId;
  priority?: PriorityId;
  assigneeId?: string | null;
  labels?: string[];
  due?: string | null;
  parentId?: string | null;
};

export async function createIssue(input: IssueInput): Promise<Issue> {
  const fields: Record<string, any> = {
    title: input.title,
    // Mark as a real task so it shows on Micro's Tasks surface.
    category: "task",
    status: statusSlug(input.status ?? "backlog"),
  };
  if (input.description) {
    fields.description = input.description;
    fields.description_html = textToHtml(input.description);
  }
  const prioritySlug = priorityMeta(input.priority ?? "none").slug;
  if (prioritySlug) fields.priority = prioritySlug;
  if (input.labels?.length) fields.labels = input.labels;
  if (input.due) fields.due = input.due;
  if (input.assigneeId) fields.assignee = input.assigneeId;
  if (input.parentId) fields.parent_task = [input.parentId];

  const meta = await loadMeta();
  const created = await actions().create({ default: fields });
  return toIssue(created, meta);
}

export async function updateIssue(
  id: string,
  input: Partial<IssueInput>,
): Promise<Issue> {
  const fields: Record<string, any> = {};
  if (input.title !== undefined) fields.title = input.title;
  if (input.description !== undefined) {
    fields.description = input.description;
    fields.description_html = textToHtml(input.description);
  }
  if (input.status !== undefined) fields.status = statusSlug(input.status);
  if (input.priority !== undefined) {
    fields.priority = priorityMeta(input.priority).slug;
  }
  if (input.labels !== undefined) fields.labels = input.labels;
  if (input.due !== undefined) fields.due = input.due;
  if (input.assigneeId !== undefined) fields.assignee = input.assigneeId;
  if (input.parentId !== undefined) {
    fields.parent_task = input.parentId ? [input.parentId] : [];
  }

  await actions().update(id, { default: fields });
  return getIssue(id);
}

export async function deleteIssue(id: string): Promise<void> {
  await actions().delete(id);
}

export type RealtimeTicket = {
  ticket: string;
  expires_in: number;
  ws_url: string | null;
};

/** Mint a short-lived ticket for the object-change WebSocket stream. */
export async function createRealtimeTicket(): Promise<RealtimeTicket> {
  const res = await getClient().realtime.createTicket();
  return {
    ticket: res.ticket,
    expires_in: res.expires_in,
    ws_url: res.ws_url ?? null,
  };
}
