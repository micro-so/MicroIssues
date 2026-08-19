import { type PriorityId, type StatusId, statusMeta } from "@/lib/types";

// --- Status icons --------------------------------------------------------
// Each status renders a 14px circle glyph whose fill/shape matches its type.

export function StatusIcon({
  status,
  size = 14,
}: {
  status: StatusId;
  size?: number;
}) {
  const { color, type } = statusMeta(status);
  const c = 7;
  const r = 6;
  switch (type) {
    case "backlog":
      return (
        <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden>
          <circle
            cx={c}
            cy={c}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="1.5"
            strokeDasharray="1.6 1.8"
          />
        </svg>
      );
    case "unstarted":
      return (
        <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden>
          <circle cx={c} cy={c} r={r} fill="none" stroke={color} strokeWidth="1.5" />
        </svg>
      );
    case "started": {
      // Partial pie fill. In Review is fuller than In Progress.
      const pct = status === "in_review" ? 0.66 : 0.35;
      const angle = pct * 2 * Math.PI;
      const x = c + 3.4 * Math.sin(angle);
      const y = c - 3.4 * Math.cos(angle);
      const large = pct > 0.5 ? 1 : 0;
      return (
        <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden>
          <circle cx={c} cy={c} r={r} fill="none" stroke={color} strokeWidth="1.5" />
          <path
            d={`M ${c} ${c} L ${c} ${c - 3.4} A 3.4 3.4 0 ${large} 1 ${x} ${y} Z`}
            fill={color}
          />
        </svg>
      );
    }
    case "completed":
      return (
        <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden>
          <circle cx={c} cy={c} r={r} fill={color} />
          <path
            d="M4.2 7.1l1.9 1.9 3.7-3.9"
            fill="none"
            stroke="#fff"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "canceled":
      return (
        <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden>
          <circle cx={c} cy={c} r={r} fill={color} />
          <path
            d="M4.8 4.8l4.4 4.4M9.2 4.8l-4.4 4.4"
            stroke="#fff"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

// --- Priority icons ------------------------------------------------------

export function PriorityIcon({
  priority,
  size = 14,
}: {
  priority: PriorityId;
  size?: number;
}) {
  if (priority === "urgent") {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden>
        <rect x="1" y="1" width="12" height="12" rx="3" fill="#fc7840" />
        <rect x="6.1" y="3.2" width="1.8" height="4.6" rx="0.9" fill="#fff" />
        <rect x="6.1" y="9.2" width="1.8" height="1.8" rx="0.9" fill="#fff" />
      </svg>
    );
  }
  if (priority === "none") {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden>
        {[0, 1, 2].map((i) => (
          <rect
            key={i}
            x={2 + i * 4}
            y={9 - i * 0}
            width="2.6"
            height="3.5"
            rx="1"
            fill="#c4c7cc"
            opacity="0.5"
          />
        ))}
      </svg>
    );
  }
  const filled = priority === "high" ? 3 : priority === "medium" ? 2 : 1;
  const bars = [
    { h: 3.5, y: 8.5 },
    { h: 6, y: 6 },
    { h: 8.5, y: 3.5 },
  ];
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden>
      {bars.map((b, i) => (
        <rect
          key={i}
          x={2 + i * 4}
          y={b.y}
          width="2.6"
          height={b.h}
          rx="1"
          fill={i < filled ? "#6b7280" : "#d0d3d9"}
          opacity={i < filled ? 1 : 0.55}
        />
      ))}
    </svg>
  );
}

export function PlusIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden>
      <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function SearchIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden>
      <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
