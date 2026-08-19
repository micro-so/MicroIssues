"use client";

import { useEffect, useState } from "react";
import {
  type IssueDraftInput,
  type PriorityId,
  type StatusId,
} from "@/lib/types";
import { issueKey } from "@/lib/format";
import { AssigneePicker, PriorityPicker, StatusPicker } from "./pickers";

// "New issue" composer. Opens with C, submits with ⌘/Ctrl+Enter.
export function CreateIssueModal({
  parentId,
  onClose,
  onCreate,
}: {
  parentId: string | null;
  onClose: () => void;
  onCreate: (input: IssueDraftInput) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<StatusId>("backlog");
  const [priority, setPriority] = useState<PriorityId>("none");
  const [assignee, setAssignee] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") submit();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  async function submit() {
    if (!title.trim() || busy) return;
    setBusy(true);
    try {
      await onCreate({
        title: title.trim(),
        description,
        status,
        priority,
        assigneeId: assignee,
        labels: [],
        due: null,
        parentId,
      });
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="animate-overlay fixed inset-0 z-[100] flex items-start justify-center bg-black/50 pt-[12vh]"
      onMouseDown={onClose}
    >
      <div
        className="animate-pop w-[600px] max-w-[92vw] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] shadow-2xl shadow-black/60"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-4 pt-3 text-[12px] text-[var(--text-faint)]">
          <span className="rounded bg-[var(--panel)] px-1.5 py-0.5">Micro</span>
          <span>›</span>
          <span>{parentId ? `Sub-issue of ${issueKey(parentId)}` : "New issue"}</span>
        </div>

        <input
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Issue title"
          className="w-full bg-transparent px-4 pt-3 text-[17px] font-semibold text-[var(--text)] outline-none placeholder:text-[var(--text-faint)]"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Add description…"
          rows={3}
          className="w-full resize-none bg-transparent px-4 pb-3 pt-2 text-[13px] text-[var(--text-muted)] outline-none placeholder:text-[var(--text-faint)]"
        />

        <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border)] px-3 py-2">
          <PickerButton>
            <StatusPicker value={status} showLabel onChange={setStatus} />
          </PickerButton>
          <PickerButton>
            <PriorityPicker value={priority} showLabel onChange={setPriority} />
          </PickerButton>
          <PickerButton>
            <AssigneePicker value={assignee} onChange={setAssignee} />
          </PickerButton>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--panel)] px-4 py-2.5">
          <span className="text-[11px] text-[var(--text-faint)]">
            <kbd className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5">⌘↵</kbd> to create
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-3 py-1.5 text-[13px] text-[var(--text-muted)] hover:bg-[var(--panel-hover)]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!title.trim() || busy}
              onClick={submit}
              className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-[13px] font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              {busy ? "Creating…" : "Create issue"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PickerButton({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-[var(--border)] bg-[var(--panel)] px-1">
      {children}
    </div>
  );
}
