// Shared types + constants for MicroIssues.
// An "Issue" maps 1:1 to a Micro `action` (task).
// - workflow status  -> Micro `status` field (a free select_str with many real-world values)
// - priority         -> Micro `priority` field (urgent | high | medium | low)
// We normalize Micro's real-world slugs into a small set of workflow groups.

export type StatusId =
  | "backlog"
  | "todo"
  | "in_progress"
  | "in_review"
  | "done"
  | "canceled";

export type PriorityId = "urgent" | "high" | "medium" | "low" | "none";

export type Person = { id: string; name: string; avatarUrl: string | null };

export type Issue = {
  id: string;
  title: string;
  description: string;
  status: StatusId;
  priority: PriorityId;
  assignee: Person | null;
  labels: string[];
  due: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  parentId: string | null;
  commentCount: number;
};

// Payload shape for create/update sent from the client.
export type IssueDraftInput = {
  title: string;
  description: string;
  status: StatusId;
  priority: PriorityId;
  assigneeId: string | null;
  labels: string[];
  due: string | null;
  parentId: string | null;
};

export type StatusMeta = {
  id: StatusId;
  label: string;
  color: string;
  // "type" is the status category, used for grouping + icon shape.
  type: "backlog" | "unstarted" | "started" | "completed" | "canceled";
};

// Order matters: board column order + list group order.
export const STATUSES: StatusMeta[] = [
  { id: "backlog", label: "Backlog", color: "#bec2c8", type: "backlog" },
  { id: "todo", label: "Todo", color: "#e2e2e2", type: "unstarted" },
  { id: "in_progress", label: "In Progress", color: "#f2c94c", type: "started" },
  { id: "in_review", label: "In Review", color: "#0f7938", type: "started" },
  { id: "done", label: "Done", color: "#5e6ad2", type: "completed" },
  { id: "canceled", label: "Canceled", color: "#95a2b3", type: "canceled" },
];

export type PriorityMeta = {
  id: PriorityId;
  label: string;
  rank: number; // higher = more important (for sorting)
  // Canonical Micro slug to write. null clears the field.
  slug: string | null;
};

export const PRIORITIES: PriorityMeta[] = [
  { id: "urgent", label: "Urgent", rank: 4, slug: "urgent" },
  { id: "high", label: "High", rank: 3, slug: "high" },
  { id: "medium", label: "Medium", rank: 2, slug: "medium" },
  { id: "low", label: "Low", rank: 1, slug: "low" },
  { id: "none", label: "No priority", rank: 0, slug: null },
];

export function statusMeta(id: StatusId): StatusMeta {
  return STATUSES.find((s) => s.id === id) ?? STATUSES[0];
}

export function priorityMeta(id: PriorityId): PriorityMeta {
  return PRIORITIES.find((p) => p.id === id) ?? PRIORITIES[4];
}

// --- Normalization of Micro's real-world slugs into our clean workflow ---

const STATUS_ALIASES: Record<string, StatusId> = {
  backlog: "backlog",
  someday: "backlog",
  icebox: "backlog",
  upcoming: "backlog",
  todo: "todo",
  to_do: "todo",
  planned: "todo",
  not_started: "todo",
  new: "todo",
  suggested: "todo",
  open: "todo",
  in_progress: "in_progress",
  in_progress_2: "in_progress",
  active: "in_progress",
  testing: "in_progress",
  in_design: "in_progress",
  waiting: "in_progress",
  on_hold: "in_progress",
  blocked: "in_progress",
  in_review: "in_review",
  under_review: "in_review",
  review: "in_review",
  needs_approval: "in_review",
  submitted: "in_review",
  done: "done",
  completed: "done",
  shipped: "done",
  resolved: "done",
  published: "done",
  approved: "done",
  closed: "done",
  read: "done",
  canceled: "canceled",
  cancelled: "canceled",
  wont_do: "canceled",
  rejected: "canceled",
  dismissed: "canceled",
  archived: "canceled",
};

// Micro's coarse `option_group` values -> our workflow (fallback when the exact
// slug isn't recognized). Micro lumps backlog+todo under "to_do" and
// in_progress+in_review under "in_progress".
export const STATUS_GROUP_TO_ID: Record<string, StatusId> = {
  to_do: "todo",
  in_progress: "in_progress",
  done: "done",
  canceled: "canceled",
  suggested: "todo",
};

export function normalizeStatus(raw: unknown): StatusId {
  if (typeof raw !== "string") return "backlog";
  return STATUS_ALIASES[raw.toLowerCase()] ?? "backlog";
}

// Resolve a Micro status option (slug + option_group) into our workflow.
// Prefer the specific slug; fall back to the coarse group.
export function resolveStatus(
  slug?: string | null,
  group?: string | null,
): StatusId {
  if (slug) {
    const bySlug = STATUS_ALIASES[slug.toLowerCase()];
    if (bySlug) return bySlug;
  }
  if (group) {
    const byGroup = STATUS_GROUP_TO_ID[group.toLowerCase()];
    if (byGroup) return byGroup;
  }
  return "backlog";
}

// Canonical slug to persist for each workflow status.
export function statusSlug(id: StatusId): string {
  return id;
}

const PRIORITY_ALIASES: Record<string, PriorityId> = {
  urgent: "urgent",
  critical: "urgent",
  high: "high",
  high_2: "high",
  medium: "medium",
  medium_2: "medium",
  normal: "medium",
  low: "low",
  low_2: "low",
};

export function normalizePriority(raw: unknown): PriorityId {
  if (typeof raw !== "string") return "none";
  return PRIORITY_ALIASES[raw.toLowerCase()] ?? "none";
}
