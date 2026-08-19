"use client";

import { useState } from "react";
import { type Issue, type PriorityId, type StatusId, statusMeta } from "@/lib/types";
import { boardColumns } from "@/lib/views";
import { sortIssues } from "@/lib/group";
import { dueLabel, issueKey } from "@/lib/format";
import { PriorityIcon, StatusIcon } from "./icons";
import { Avatar } from "./pickers";

// Kanban board grouped by workflow status with drag-to-move columns.
export function BoardView({
  issues,
  onOpen,
  onPatch,
}: {
  issues: Issue[];
  onOpen: (id: string) => void;
  onPatch: (id: string, patch: { status?: StatusId; priority?: PriorityId }) => void;
}) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<StatusId | null>(null);

  return (
    <div className="flex h-full gap-3 overflow-x-auto px-4 py-3">
      {boardColumns().map((status) => {
        const meta = statusMeta(status);
        const colIssues = sortIssues(issues.filter((i) => i.status === status));
        return (
          <div
            key={status}
            onDragOver={(e) => {
              e.preventDefault();
              setOverCol(status);
            }}
            onDrop={() => {
              if (dragId) onPatch(dragId, { status });
              setDragId(null);
              setOverCol(null);
            }}
            className={`flex w-72 shrink-0 flex-col rounded-lg ${
              overCol === status ? "bg-[var(--panel)]/60" : ""
            }`}
          >
            <div className="flex items-center gap-2 px-2 py-2">
              <StatusIcon status={status} />
              <span className="text-[13px] font-medium text-[var(--text)]">{meta.label}</span>
              <span className="text-[12px] text-[var(--text-faint)]">{colIssues.length}</span>
            </div>
            <div className="flex flex-1 flex-col gap-2 overflow-y-auto px-0.5 pb-4">
              {colIssues.map((issue) => (
                <BoardCard
                  key={issue.id}
                  issue={issue}
                  onOpen={onOpen}
                  onDragStart={() => setDragId(issue.id)}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function BoardCard({
  issue,
  onOpen,
  onDragStart,
}: {
  issue: Issue;
  onOpen: (id: string) => void;
  onDragStart: () => void;
}) {
  const due = dueLabel(issue.due);
  return (
    <div
      draggable
      onDragStart={onDragStart}
      onClick={() => onOpen(issue.id)}
      className="cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--panel)] p-2.5 hover:border-[var(--text-faint)]"
    >
      <div className="mb-1.5 flex items-center gap-2">
        <span className="font-mono text-[11px] text-[var(--text-faint)]">
          {issueKey(issue.id)}
        </span>
        <div className="ml-auto">
          <PriorityIcon priority={issue.priority} />
        </div>
      </div>
      <div className="mb-2 line-clamp-2 text-[13px] text-[var(--text)]">{issue.title}</div>
      <div className="flex items-center gap-2">
        {issue.labels.slice(0, 1).map((l) => (
          <span
            key={l}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            {l}
          </span>
        ))}
        {due && (
          <span className={`text-[11px] ${due.overdue ? "text-rose-400" : "text-[var(--text-muted)]"}`}>
            {due.text}
          </span>
        )}
        <div className="ml-auto">
          <Avatar name={issue.assignee?.name ?? null} size={18} />
        </div>
      </div>
    </div>
  );
}

export type { PriorityId };
