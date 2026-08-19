"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type Issue, type IssueDraftInput } from "@/lib/types";
import { type GroupBy, type Layout, getView } from "@/lib/views";
import * as api from "@/lib/api";
import {
  connectRealtime,
  type ObjectChangeEvent,
  type RealtimeStatus,
} from "@/lib/realtime";
import { SearchIcon } from "./icons";
import { MenuItem, Popover } from "./Popover";
import { Sidebar } from "./Sidebar";
import { ListView } from "./ListView";
import { BoardView } from "./BoardView";
import { IssueDetail } from "./IssueDetail";
import { CreateIssueModal } from "./CreateIssueModal";

const GROUP_OPTIONS: { id: GroupBy; label: string }[] = [
  { id: "status", label: "Status" },
  { id: "priority", label: "Priority" },
  { id: "assignee", label: "Assignee" },
  { id: "label", label: "Label" },
  { id: "none", label: "No grouping" },
];

export function App() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [viewId, setViewId] = useState("all");
  const [layout, setLayout] = useState<Layout>("list");
  const [groupBy, setGroupBy] = useState<GroupBy>("status");
  const [query, setQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createParent, setCreateParent] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<RealtimeStatus>("idle");
  const [liveDetail, setLiveDetail] = useState<string | undefined>();
  // Debounce bursty realtime events so we don't fan out N GETs for one edit.
  const pendingIds = useRef<Set<string>>(new Set());
  const flushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const view = getView(viewId);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setIssues(await api.fetchIssues());
    } catch (e: any) {
      setError(e?.message ?? "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Apply a realtime action change: delete removes locally; create/update/restore
  // refetch the affected issues and merge. Unknown/automation rows that 404 are skipped.
  const applyRealtime = useCallback((change: ObjectChangeEvent) => {
    if (change.event === "delete") {
      const gone = new Set(change.objectIds);
      setIssues((prev) => prev.filter((i) => !gone.has(i.id)));
      setSelectedId((cur) => (cur && gone.has(cur) ? null : cur));
      return;
    }
    for (const id of change.objectIds) pendingIds.current.add(id);
    if (flushTimer.current) clearTimeout(flushTimer.current);
    flushTimer.current = setTimeout(async () => {
      const ids = [...pendingIds.current];
      pendingIds.current.clear();
      const results = await Promise.allSettled(
        ids.map(async (id) => {
          const { issue } = await api.fetchIssue(id);
          return issue;
        }),
      );
      const upserts = results
        .filter((r): r is PromiseFulfilledResult<Issue> => r.status === "fulfilled")
        .map((r) => r.value);
      if (!upserts.length) return;
      setIssues((prev) => {
        const byId = new Map(prev.map((i) => [i.id, i]));
        for (const issue of upserts) byId.set(issue.id, issue);
        return [...byId.values()].sort((a, b) => {
          const at = a.updatedAt ?? "";
          const bt = b.updatedAt ?? "";
          return bt.localeCompare(at);
        });
      });
    }, 150);
  }, []);

  useEffect(() => {
    const stop = connectRealtime({
      onChange: applyRealtime,
      onStatus: (s, detail) => {
        setLiveStatus(s);
        setLiveDetail(detail);
      },
    });
    return () => {
      stop();
      if (flushTimer.current) clearTimeout(flushTimer.current);
    };
  }, [applyRealtime]);

  // When switching views, adopt that view's preferred layout.
  const selectView = (id: string) => {
    setViewId(id);
    setLayout(getView(id).defaultLayout);
    setSelectedId(null);
  };

  const visible = useMemo(() => {
    let list = issues.filter(view.match);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.labels.some((l) => l.toLowerCase().includes(q)),
      );
    }
    return list;
  }, [issues, view, query]);

  const selected = issues.find((i) => i.id === selectedId) ?? null;

  // Optimistic patch: update local state immediately, persist, then reconcile.
  const patch = useCallback(
    async (id: string, p: Partial<IssueDraftInput>) => {
      setIssues((prev) =>
        prev.map((i) => (i.id === id ? { ...i, ...normalizeLocal(i, p) } : i)),
      );
      try {
        const updated = await api.updateIssue(id, p);
        setIssues((prev) => prev.map((i) => (i.id === id ? updated : i)));
      } catch {
        load(); // roll back to server truth on failure
      }
    },
    [load],
  );

  const create = useCallback(
    async (input: IssueDraftInput) => {
      const created = await api.createIssue(input);
      setIssues((prev) => [created, ...prev]);
      if (!input.parentId) setSelectedId(created.id);
    },
    [],
  );

  const remove = useCallback(
    async (id: string) => {
      if (!confirm("Delete this issue? This removes the task in Micro.")) return;
      setIssues((prev) => prev.filter((i) => i.id !== id));
      setSelectedId(null);
      try {
        await api.deleteIssue(id);
      } catch {
        load();
      }
    },
    [load],
  );

  const openCreate = (parentId: string | null = null) => {
    setCreateParent(parentId);
    setCreateOpen(true);
  };

  // Global keyboard shortcuts.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      const typing = ["INPUT", "TEXTAREA"].includes(target.tagName);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowSearch((s) => !s);
        return;
      }
      if (typing) return;
      if (e.key === "c" || e.key === "C") {
        e.preventDefault();
        openCreate(null);
      } else if (e.key === "Escape") {
        setSelectedId(null);
        setShowSearch(false);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--bg)] text-[var(--text)]">
      <Sidebar
        issues={issues}
        activeViewId={viewId}
        onSelectView={selectView}
        onNewIssue={() => openCreate(null)}
        onSearch={() => setShowSearch((s) => !s)}
      />

      <main className="flex min-w-0 flex-1 flex-col bg-[var(--bg-elevated)]">
        {/* Header */}
        <header className="flex h-12 shrink-0 items-center gap-3 border-b border-[var(--border)] px-4">
          <h1 className="text-[14px] font-semibold text-[var(--text)]">{view.name}</h1>
          <span className="text-[12px] text-[var(--text-faint)]">{visible.length}</span>
          <LivePill status={liveStatus} detail={liveDetail} />

          {showSearch && (
            <div className="flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--panel)] px-2">
              <SearchIcon />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by title or label…"
                className="h-7 w-56 bg-transparent text-[13px] outline-none"
              />
            </div>
          )}

          <div className="ml-auto flex items-center gap-2">
            {layout === "list" && (
              <Popover
                width={190}
                align="right"
                trigger={() => (
                  <span className="flex h-8 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--panel)] px-2.5 text-[13px] text-[var(--text-muted)] hover:bg-[var(--panel-hover)]">
                    Group:{" "}
                    <span className="text-[var(--text)]">
                      {GROUP_OPTIONS.find((g) => g.id === groupBy)?.label}
                    </span>
                  </span>
                )}
              >
                {(close) => (
                  <>
                    {GROUP_OPTIONS.map((g) => (
                      <MenuItem
                        key={g.id}
                        selected={g.id === groupBy}
                        onClick={() => {
                          setGroupBy(g.id);
                          close();
                        }}
                      >
                        {g.label}
                      </MenuItem>
                    ))}
                  </>
                )}
              </Popover>
            )}

            <div className="flex items-center rounded-md border border-[var(--border)] bg-[var(--panel)] p-0.5">
              {(["list", "board"] as Layout[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLayout(l)}
                  className={`rounded px-2.5 py-1 text-[12px] capitalize ${
                    layout === l
                      ? "bg-[var(--panel-hover)] text-[var(--text)]"
                      : "text-[var(--text-muted)]"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* Body */}
        <div className="flex min-h-0 flex-1">
          <div className="min-w-0 flex-1">
            {loading ? (
              <Centered>Loading issues from Micro…</Centered>
            ) : error ? (
              <Centered>
                <span className="text-rose-400">{error}</span>
                <button
                  onClick={load}
                  className="mt-2 rounded-md border border-[var(--border)] px-3 py-1.5 text-[13px] hover:bg-[var(--panel)]"
                >
                  Retry
                </button>
              </Centered>
            ) : layout === "board" ? (
              <BoardView issues={visible} onOpen={setSelectedId} onPatch={patch} />
            ) : (
              <ListView
                issues={visible}
                groupBy={groupBy}
                onOpen={setSelectedId}
                onPatch={patch}
              />
            )}
          </div>

          {selected && (
            <IssueDetail
              issue={selected}
              onClose={() => setSelectedId(null)}
              onPatch={patch}
              onDelete={remove}
              onOpen={setSelectedId}
              onCreateSub={(pid) => openCreate(pid)}
            />
          )}
        </div>
      </main>

      {createOpen && (
        <CreateIssueModal
          parentId={createParent}
          onClose={() => setCreateOpen(false)}
          onCreate={create}
        />
      )}
    </div>
  );
}

// Apply a client-side patch to an issue for optimistic rendering (assignee is a
// name string in the picker; we mirror it into the assignee object shape).
function normalizeLocal(issue: Issue, p: Partial<IssueDraftInput>): Partial<Issue> {
  const next: Partial<Issue> = {};
  if (p.title !== undefined) next.title = p.title;
  if (p.description !== undefined) next.description = p.description;
  if (p.status !== undefined) next.status = p.status;
  if (p.priority !== undefined) next.priority = p.priority;
  if (p.labels !== undefined) next.labels = p.labels;
  if (p.due !== undefined) next.due = p.due;
  if (p.assigneeId !== undefined) {
    next.assignee = p.assigneeId
      ? { id: p.assigneeId, name: p.assigneeId, avatarUrl: null }
      : null;
  }
  return next;
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-full flex-col items-center justify-center text-[13px] text-[var(--text-muted)]">
      {children}
    </div>
  );
}

function LivePill({
  status,
  detail,
}: {
  status: RealtimeStatus;
  detail?: string;
}) {
  if (status === "idle") return null;
  const tone =
    status === "live"
      ? "text-emerald-400"
      : status === "error"
        ? "text-rose-400"
        : "text-[var(--text-faint)]";
  const label =
    status === "live"
      ? "Live"
      : status === "connecting"
        ? "Connecting…"
        : status === "reconnecting"
          ? "Reconnecting…"
          : "Offline";
  return (
    <span
      title={detail ?? label}
      className={`inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-2 py-0.5 text-[11px] ${tone}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === "live"
            ? "bg-emerald-400"
            : status === "error"
              ? "bg-rose-400"
              : "bg-[var(--text-faint)]"
        }`}
      />
      {label}
    </span>
  );
}
