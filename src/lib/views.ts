import { type Issue, type StatusId, STATUSES } from "./types";

// A "view" is a saved filter shown in the left nav (Inbox, My issues, etc.).
// Filtering runs client-side over loaded issues.
export type GroupBy = "status" | "priority" | "assignee" | "label" | "none";
export type Layout = "list" | "board";

export type View = {
  id: string;
  name: string;
  section: "Workspace" | "Your issues";
  defaultLayout: Layout;
  // Statuses considered "hidden by default" are still reachable via this filter.
  match: (issue: Issue) => boolean;
};

const ACTIVE: StatusId[] = ["todo", "in_progress", "in_review"];

export const VIEWS: View[] = [
  {
    id: "all",
    name: "All issues",
    section: "Workspace",
    defaultLayout: "list",
    match: () => true,
  },
  {
    id: "active",
    name: "Active",
    section: "Workspace",
    defaultLayout: "board",
    match: (i) => ACTIVE.includes(i.status),
  },
  {
    id: "backlog",
    name: "Backlog",
    section: "Workspace",
    defaultLayout: "list",
    match: (i) => i.status === "backlog",
  },
  {
    id: "assigned",
    name: "Assigned",
    section: "Your issues",
    defaultLayout: "list",
    match: (i) => i.assignee !== null,
  },
  {
    id: "created",
    name: "Recently updated",
    section: "Your issues",
    defaultLayout: "list",
    match: () => true,
  },
];

export function getView(id: string): View {
  return VIEWS.find((v) => v.id === id) ?? VIEWS[0];
}

export const VIEW_SECTIONS: View["section"][] = ["Workspace", "Your issues"];

// Board columns show all six workflow statuses, including Canceled.
export function boardColumns(): StatusId[] {
  return STATUSES.map((s) => s.id);
}
