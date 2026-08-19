import {
  type Issue,
  type PriorityId,
  type StatusId,
  PRIORITIES,
  STATUSES,
  priorityMeta,
  statusMeta,
} from "./types";
import type { GroupBy } from "./views";

export type Group = {
  key: string;
  label: string;
  // Optional glyph descriptor for the header.
  status?: StatusId;
  priority?: PriorityId;
  issues: Issue[];
};

export function groupIssues(issues: Issue[], by: GroupBy): Group[] {
  if (by === "status") {
    return STATUSES.map((s) => ({
      key: s.id,
      label: s.label,
      status: s.id,
      issues: issues.filter((i) => i.status === s.id),
    }));
  }
  if (by === "priority") {
    return PRIORITIES.map((p) => ({
      key: p.id,
      label: p.label,
      priority: p.id,
      issues: issues.filter((i) => i.priority === p.id),
    })).sort((a, b) => priorityMeta(b.priority!).rank - priorityMeta(a.priority!).rank);
  }
  if (by === "assignee") {
    const names = new Map<string, Issue[]>();
    for (const i of issues) {
      const key = i.assignee?.name ?? "__none__";
      if (!names.has(key)) names.set(key, []);
      names.get(key)!.push(i);
    }
    return [...names.entries()].map(([key, list]) => ({
      key,
      label: key === "__none__" ? "No assignee" : key,
      issues: list,
    }));
  }
  if (by === "label") {
    const labels = new Map<string, Issue[]>();
    for (const i of issues) {
      const keys = i.labels.length ? i.labels : ["__none__"];
      for (const l of keys) {
        if (!labels.has(l)) labels.set(l, []);
        labels.get(l)!.push(i);
      }
    }
    return [...labels.entries()].map(([key, list]) => ({
      key,
      label: key === "__none__" ? "No label" : key,
      issues: list,
    }));
  }
  return [{ key: "all", label: "All", issues }];
}

export function sortIssues(issues: Issue[]): Issue[] {
  return [...issues].sort((a, b) => {
    const pr = priorityMeta(b.priority).rank - priorityMeta(a.priority).rank;
    if (pr !== 0) return pr;
    return (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
  });
}

export { statusMeta };
