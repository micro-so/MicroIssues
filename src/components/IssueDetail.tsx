"use client";

import { useEffect, useState } from "react";
import { type Issue, type IssueDraftInput, statusMeta } from "@/lib/types";
import { fetchIssue } from "@/lib/api";
import { issueKey, relativeDate } from "@/lib/format";
import { StatusIcon } from "./icons";
import { AssigneePicker, PriorityPicker, StatusPicker } from "./pickers";

type Patch = Partial<IssueDraftInput>;

export function IssueDetail({
  issue,
  onClose,
  onPatch,
  onDelete,
  onOpen,
  onCreateSub,
}: {
  issue: Issue;
  onClose: () => void;
  onPatch: (id: string, patch: Patch) => void;
  onDelete: (id: string) => void;
  onOpen: (id: string) => void;
  onCreateSub: (parentId: string) => void;
}) {
  const [children, setChildren] = useState<Issue[]>([]);
  const [title, setTitle] = useState(issue.title);
  const [desc, setDesc] = useState(issue.description);
  const [labelInput, setLabelInput] = useState("");

  // Keep local edit buffers in sync when a different issue is opened.
  useEffect(() => {
    setTitle(issue.title);
    setDesc(issue.description);
  }, [issue.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let live = true;
    fetchIssue(issue.id)
      .then((r) => live && setChildren(r.children))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [issue.id]);

  const commit = (patch: Patch) => onPatch(issue.id, patch);

  return (
    <div className="animate-slide flex h-full w-[420px] shrink-0 flex-col border-l border-[var(--border)] bg-[var(--bg-elevated)]">
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-[var(--border)] px-4 py-2.5">
        <span className="font-mono text-[12px] text-[var(--text-faint)]">
          {issueKey(issue.id)}
        </span>
        <span className="ml-auto text-[11px] text-[var(--text-faint)]">
          Updated {relativeDate(issue.updatedAt)}
        </span>
        <button
          type="button"
          onClick={() => onDelete(issue.id)}
          className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--panel-hover)] hover:text-rose-400"
          title="Delete issue"
        >
          <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden>
            <path
              d="M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5l.6 8h5.8l.6-8"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--panel-hover)]"
          title="Close (Esc)"
        >
          <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden>
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Title + description */}
        <div className="px-4 pt-4">
          <textarea
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => title.trim() && title !== issue.title && commit({ title: title.trim() })}
            rows={1}
            className="w-full resize-none bg-transparent text-[16px] font-semibold text-[var(--text)] outline-none"
          />
          <textarea
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            onBlur={() => desc !== issue.description && commit({ description: desc })}
            placeholder="Add description…"
            rows={4}
            className="mt-2 w-full resize-none bg-transparent text-[13px] leading-relaxed text-[var(--text-muted)] outline-none"
          />
        </div>

        {/* Sub-issues (Micro parent_task) */}
        <div className="mt-2 px-4 pb-4">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wide text-[var(--text-faint)]">
              Sub-issues
            </span>
            <button
              type="button"
              onClick={() => onCreateSub(issue.id)}
              className="text-[12px] text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              + Add
            </button>
          </div>
          {children.length === 0 ? (
            <div className="text-[12px] text-[var(--text-faint)]">No sub-issues</div>
          ) : (
            <div className="rounded-md border border-[var(--border)]">
              {children.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onOpen(c.id)}
                  className="flex w-full items-center gap-2 border-b border-[var(--border-soft)] px-2.5 py-1.5 text-left last:border-0 hover:bg-[var(--panel)]"
                >
                  <StatusIcon status={c.status} />
                  <span className="truncate text-[13px] text-[var(--text)]">{c.title}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Properties sidebar */}
      <div className="border-t border-[var(--border)] px-4 py-3">
        <Property label="Status">
          <StatusPicker value={issue.status} showLabel onChange={(v) => commit({ status: v })} />
        </Property>
        <Property label="Priority">
          <PriorityPicker value={issue.priority} showLabel onChange={(v) => commit({ priority: v })} />
        </Property>
        <Property label="Assignee">
          <AssigneePicker
            value={issue.assignee?.name ?? null}
            onChange={(v) => commit({ assigneeId: v })}
          />
        </Property>
        <Property label="Due date">
          <input
            type="date"
            value={issue.due ? issue.due.slice(0, 10) : ""}
            onChange={(e) =>
              commit({ due: e.target.value ? new Date(e.target.value).toISOString() : null })
            }
            className="rounded-md bg-transparent px-1.5 py-1 text-[13px] text-[var(--text)] outline-none hover:bg-[var(--panel-hover)] [color-scheme:dark]"
          />
        </Property>
        <Property label="Labels">
          <div className="flex flex-wrap items-center gap-1.5">
            {issue.labels.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => commit({ labels: issue.labels.filter((x) => x !== l) })}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2 py-0.5 text-[11px] text-[var(--text-muted)] hover:text-rose-400"
              >
                <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                {l}
              </button>
            ))}
            <input
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && labelInput.trim()) {
                  const next = [...new Set([...issue.labels, labelInput.trim()])];
                  commit({ labels: next });
                  setLabelInput("");
                }
              }}
              placeholder="+ Label"
              className="w-20 bg-transparent text-[12px] text-[var(--text-muted)] outline-none"
            />
          </div>
        </Property>
        <div className="pt-1 text-[11px] text-[var(--text-faint)]">
          {statusMeta(issue.status).label} · Created {relativeDate(issue.createdAt)}
        </div>
      </div>
    </div>
  );
}

function Property({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 py-1.5">
      <span className="w-20 shrink-0 pt-1 text-[12px] text-[var(--text-faint)]">{label}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
