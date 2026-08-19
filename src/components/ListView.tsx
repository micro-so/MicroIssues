"use client";

import { type Issue, type PriorityId, type StatusId, priorityMeta } from "@/lib/types";
import { groupIssues, sortIssues } from "@/lib/group";
import type { GroupBy } from "@/lib/views";
import { PriorityIcon, StatusIcon } from "./icons";
import { Avatar } from "./pickers";
import { IssueRow } from "./IssueRow";

export function ListView({
  issues,
  groupBy,
  onOpen,
  onPatch,
}: {
  issues: Issue[];
  groupBy: GroupBy;
  onOpen: (id: string) => void;
  onPatch: (id: string, patch: { status?: StatusId; priority?: PriorityId }) => void;
}) {
  const groups = groupIssues(issues, groupBy).filter((g) => g.issues.length > 0);

  if (issues.length === 0) return <EmptyState />;

  return (
    <div className="h-full overflow-y-auto">
      {groups.map((g) => (
        <section key={g.key}>
          <div className="sticky top-0 z-10 flex items-center gap-2 bg-[var(--bg-elevated)] px-4 py-1.5">
            {g.status && <StatusIcon status={g.status} />}
            {g.priority && <PriorityIcon priority={g.priority} />}
            {!g.status && !g.priority && g.label !== "No assignee" && (
              <Avatar name={g.label} size={16} />
            )}
            <span className="text-[13px] font-medium text-[var(--text)]">{g.label}</span>
            <span className="text-[12px] text-[var(--text-faint)]">{g.issues.length}</span>
          </div>
          {sortIssues(g.issues).map((issue) => (
            <IssueRow key={issue.id} issue={issue} onOpen={onOpen} onPatch={onPatch} />
          ))}
        </section>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <div className="mb-2 text-[15px] font-medium text-[var(--text)]">No issues</div>
      <div className="text-[13px] text-[var(--text-muted)]">
        Create your first issue with <kbd className="rounded bg-[var(--panel)] px-1.5 py-0.5">C</kbd>
      </div>
    </div>
  );
}

export { priorityMeta };
export type { Issue, PriorityId };
