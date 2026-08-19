// Small display helpers shared across the UI.

export function relativeDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = Date.now();
  const diff = d.getTime() - now;
  const day = 86_400_000;
  const abs = Math.abs(diff);
  if (abs < day) return "today";
  const days = Math.round(abs / day);
  if (days < 7) return diff < 0 ? `${days}d ago` : `in ${days}d`;
  // Fall back to a short date like "Jul 21".
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function dueLabel(iso: string | null): { text: string; overdue: boolean } | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const overdue = d.getTime() < Date.now() - 86_400_000;
  return {
    text: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    overdue,
  };
}

// A short issue identifier derived from the Micro id.
export function issueKey(id: string): string {
  const hex = id.replace(/[^0-9a-f]/gi, "").slice(0, 6);
  const num = parseInt(hex || "0", 16) % 1000;
  return `MIC-${num.toString().padStart(3, "0")}`;
}
