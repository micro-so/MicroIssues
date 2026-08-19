"use client";

import { type Issue } from "@/lib/types";
import { VIEWS, VIEW_SECTIONS, type View } from "@/lib/views";
import { PlusIcon, SearchIcon } from "./icons";

export function Sidebar({
  issues,
  activeViewId,
  onSelectView,
  onNewIssue,
  onSearch,
}: {
  issues: Issue[];
  activeViewId: string;
  onSelectView: (id: string) => void;
  onNewIssue: () => void;
  onSearch: () => void;
}) {
  const countFor = (view: View) => issues.filter(view.match).length;

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--bg)]">
      {/* Workspace header */}
      <div className="flex items-center gap-2 px-3 py-3">
        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--accent)] text-[13px] font-semibold text-white">
          M
        </div>
        <span className="text-[13px] font-semibold text-[var(--text)]">Micro</span>
        <span className="ml-auto rounded bg-[var(--panel)] px-1.5 py-0.5 text-[10px] text-[var(--text-faint)]">
          tasks
        </span>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1.5 px-2 pb-2">
        <button
          type="button"
          onClick={onNewIssue}
          className="flex h-8 flex-1 items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--panel)] px-2.5 text-[13px] text-[var(--text)] hover:bg-[var(--panel-hover)]"
        >
          <PlusIcon size={14} />
          New issue
        </button>
        <button
          type="button"
          onClick={onSearch}
          className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--panel)] text-[var(--text-muted)] hover:bg-[var(--panel-hover)]"
          title="Search (⌘K)"
        >
          <SearchIcon />
        </button>
      </div>

      {/* View sections */}
      <nav className="flex-1 overflow-y-auto px-2 pb-4">
        {VIEW_SECTIONS.map((section) => (
          <div key={section} className="mb-4">
            <div className="px-2 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wide text-[var(--text-faint)]">
              {section}
            </div>
            {VIEWS.filter((v) => v.section === section).map((view) => {
              const active = view.id === activeViewId;
              return (
                <button
                  key={view.id}
                  type="button"
                  onClick={() => onSelectView(view.id)}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[13px] ${
                    active
                      ? "bg-[var(--panel-hover)] text-[var(--text)]"
                      : "text-[var(--text-muted)] hover:bg-[var(--panel)] hover:text-[var(--text)]"
                  }`}
                >
                  <ViewIcon id={view.id} />
                  <span className="flex-1 text-left">{view.name}</span>
                  <span className="text-[11px] text-[var(--text-faint)]">
                    {countFor(view)}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="border-t border-[var(--border)] px-3 py-2 text-[11px] text-[var(--text-faint)]">
        Powered by Micro SDK
      </div>
    </aside>
  );
}

function ViewIcon({ id }: { id: string }) {
  const paths: Record<string, React.ReactNode> = {
    all: <path d="M2 4h12M2 8h12M2 12h8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />,
    active: <circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" strokeWidth="1.4" />,
    backlog: (
      <circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="1.5 1.8" />
    ),
    assigned: (
      <>
        <circle cx="8" cy="6" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <path d="M3.5 13c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4" fill="none" stroke="currentColor" strokeWidth="1.3" />
      </>
    ),
    created: <path d="M8 4v4l2.5 2.5M8 14A6 6 0 108 2a6 6 0 000 12z" fill="none" stroke="currentColor" strokeWidth="1.3" />,
  };
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" className="shrink-0 text-[var(--text-muted)]" aria-hidden>
      {paths[id] ?? paths.all}
    </svg>
  );
}
