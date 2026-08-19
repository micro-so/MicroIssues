"use client";

import { type Issue, type PriorityId, type StatusId } from "@/lib/types";
import { dueLabel, issueKey, relativeDate } from "@/lib/format";
import { Avatar, PriorityPicker, StatusPicker } from "./pickers";

// A single issue line in the list.
export function IssueRow({
  issue,
  onOpen,
  onPatch,
  draggable = false,
  onDragStart,
}: {
  issue: Issue;
  onOpen: (id: string) => void;
  onPatch: (id: string, patch: { status?: StatusId; priority?: PriorityId }) => void;
  draggable?: boolean;
  onDragStart?: (id: string) => void;
}) {
  const due = dueLabel(issue.due);
  return (
    <div
      draggable={draggable}
      onDragStart={() => onDragStart?.(issue.id)}
      onClick={() => onOpen(issue.id)}
      className="group flex h-11 cursor-pointer items-center gap-3 border-b border-[var(--border-soft)] px-4 hover:bg-[var(--panel)]"
    >
      <PriorityPicker
        value={issue.priority}
        onChange={(v) => onPatch(issue.id, { priority: v })}
      />
      <span className="w-14 shrink-0 font-mono text-[12px] text-[var(--text-faint)]">
        {issueKey(issue.id)}
      </span>
      <StatusPicker
        value={issue.status}
        onChange={(v) => onPatch(issue.id, { status: v })}
      />
      <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--text)]">
        {issue.title}
      </span>

      <div className="flex shrink-0 items-center gap-2">
        {issue.labels.slice(0, 2).map((label) => (
          <span
            key={label}
            className="hidden items-center gap-1 rounded-full border border-[var(--border)] px-2 py-0.5 text-[11px] text-[var(--text-muted)] sm:inline-flex"
          >
            <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
            {label}
          </span>
        ))}
        {due && (
          <span
            className={`hidden text-[12px] sm:inline ${
              due.overdue ? "text-rose-400" : "text-[var(--text-muted)]"
            }`}
          >
            {due.text}
          </span>
        )}
        {issue.commentCount > 0 && (
          <span className="hidden items-center gap-1 text-[12px] text-[var(--text-muted)] sm:inline-flex">
            <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden>
              <path
                d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
            </svg>
            {issue.commentCount}
          </span>
        )}
        <span className="w-12 text-right text-[12px] text-[var(--text-faint)]">
          {relativeDate(issue.updatedAt)}
        </span>
        <Avatar name={issue.assignee?.name ?? null} />
      </div>
    </div>
  );
}
