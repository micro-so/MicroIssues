"use client";

import {
  type PriorityId,
  type StatusId,
  PRIORITIES,
  STATUSES,
  priorityMeta,
  statusMeta,
} from "@/lib/types";
import { PriorityIcon, StatusIcon } from "./icons";
import { MenuItem, Popover } from "./Popover";

// Compact trigger used across list rows / detail panel.
function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex h-6 items-center gap-1.5 rounded-md px-1.5 text-[13px] text-[var(--text-muted)] hover:bg-[var(--panel-hover)]">
      {children}
    </span>
  );
}

export function StatusPicker({
  value,
  onChange,
  showLabel = false,
}: {
  value: StatusId;
  onChange: (v: StatusId) => void;
  showLabel?: boolean;
}) {
  const meta = statusMeta(value);
  return (
    <Popover
      width={220}
      trigger={() => (
        <Chip>
          <StatusIcon status={value} />
          {showLabel && <span className="text-[var(--text)]">{meta.label}</span>}
        </Chip>
      )}
    >
      {(close) => (
        <>
          <div className="px-2.5 pb-1 pt-1 text-[11px] font-medium uppercase tracking-wide text-[var(--text-faint)]">
            Status
          </div>
          {STATUSES.map((s) => (
            <MenuItem
              key={s.id}
              selected={s.id === value}
              onClick={() => {
                onChange(s.id);
                close();
              }}
            >
              <span className="flex items-center gap-2">
                <StatusIcon status={s.id} />
                {s.label}
              </span>
            </MenuItem>
          ))}
        </>
      )}
    </Popover>
  );
}

export function PriorityPicker({
  value,
  onChange,
  showLabel = false,
}: {
  value: PriorityId;
  onChange: (v: PriorityId) => void;
  showLabel?: boolean;
}) {
  const meta = priorityMeta(value);
  return (
    <Popover
      width={200}
      trigger={() => (
        <Chip>
          <PriorityIcon priority={value} />
          {showLabel && <span className="text-[var(--text)]">{meta.label}</span>}
        </Chip>
      )}
    >
      {(close) => (
        <>
          <div className="px-2.5 pb-1 pt-1 text-[11px] font-medium uppercase tracking-wide text-[var(--text-faint)]">
            Priority
          </div>
          {PRIORITIES.map((p) => (
            <MenuItem
              key={p.id}
              selected={p.id === value}
              onClick={() => {
                onChange(p.id);
                close();
              }}
            >
              <span className="flex items-center gap-2">
                <PriorityIcon priority={p.id} />
                {p.label}
              </span>
            </MenuItem>
          ))}
        </>
      )}
    </Popover>
  );
}

// Assignee is a free-text ref on Micro; we support setting a display name or
// clearing it. (Account lookup isn't exposed to this API key.)
export function AssigneePicker({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (v: string | null) => void;
}) {
  return (
    <Popover
      width={230}
      trigger={() => (
        <Chip>
          <Avatar name={value} />
          {value && <span className="text-[var(--text)]">{value}</span>}
        </Chip>
      )}
    >
      {(close) => (
        <div className="p-1.5">
          <div className="px-1 pb-1.5 text-[11px] font-medium uppercase tracking-wide text-[var(--text-faint)]">
            Assign to
          </div>
          <input
            autoFocus
            defaultValue={value ?? ""}
            placeholder="Type a name…"
            className="w-full rounded-md border border-[var(--border)] bg-[var(--panel)] px-2 py-1.5 text-[13px] outline-none focus:border-[var(--accent)]"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const v = (e.target as HTMLInputElement).value.trim();
                onChange(v || null);
                close();
              }
            }}
          />
          <button
            type="button"
            onClick={() => {
              onChange(null);
              close();
            }}
            className="mt-1 w-full rounded-md px-2 py-1.5 text-left text-[13px] text-[var(--text-muted)] hover:bg-[var(--panel-hover)]"
          >
            No assignee
          </button>
        </div>
      )}
    </Popover>
  );
}

export function Avatar({ name, size = 18 }: { name: string | null; size?: number }) {
  if (!name) {
    return (
      <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden>
        <circle
          cx="9"
          cy="9"
          r="8"
          fill="none"
          stroke="#4b4f57"
          strokeWidth="1.2"
          strokeDasharray="1.6 1.8"
        />
        <circle cx="9" cy="7.2" r="2.4" fill="#4b4f57" />
        <path d="M4.5 14c0-2.4 2-3.6 4.5-3.6s4.5 1.2 4.5 3.6" fill="#4b4f57" />
      </svg>
    );
  }
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  const hue = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  return (
    <span
      className="inline-flex items-center justify-center rounded-full font-medium text-white"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.44,
        background: `hsl(${hue} 55% 45%)`,
      }}
    >
      {initials}
    </span>
  );
}
