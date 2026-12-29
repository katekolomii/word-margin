export type ViewMode = "week" | "month";

export type Section =
  | "reading"
  | "listening"
  | "writing"
  | "speaking"
  | "words"
  | "review";

// 0 = Monday … 6 = Sunday
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface PlannedActivity {
  id: string;
  section: Section;
  dayOfWeek: DayOfWeek;
  weekStart: string; // ISO date (YYYY-MM-DD), Monday of the week
  completed: boolean; // derived from tasks_completed, never stored
}

export interface WeeklyTarget {
  section: Section;
  target: number;
  completed: number; // derived from tasks_completed this week
}

export const SECTIONS: Section[] = [
  "reading",
  "listening",
  "writing",
  "speaking",
  "words",
  "review",
];

export function isSection(value: unknown): value is Section {
  return typeof value === "string" && SECTIONS.includes(value as Section);
}

export const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function sectionLabel(section: Section): string {
  return section.charAt(0).toUpperCase() + section.slice(1);
}

export function sectionHref(section: Section): string {
  return `/${section}`;
}

/**
 * Visual tokens per section. Values are CSS so they can be dropped straight
 * into inline `style` (var() references resolve against globals.css @theme).
 */
export const sectionColors: Record<
  Section,
  { fg: string; pillBg: string; iconBg: string; dim: string }
> = {
  reading: {
    fg: "var(--color-violet)",
    pillBg: "var(--color-violet-dim)",
    iconBg: "rgba(138,90,74,.15)",
    dim: "var(--color-violet-dim)",
  },
  listening: {
    fg: "var(--color-cobalt)",
    pillBg: "var(--color-cobalt-dim)",
    iconBg: "rgba(46,38,33,.15)",
    dim: "var(--color-cobalt-dim)",
  },
  writing: {
    fg: "var(--color-indigo)",
    pillBg: "rgba(92,22,34,.1)",
    iconBg: "rgba(92,22,34,.15)",
    dim: "rgba(92,22,34,.12)",
  },
  speaking: {
    fg: "var(--color-rose)",
    pillBg: "var(--color-rose-dim)",
    iconBg: "rgba(124,31,53,.15)",
    dim: "var(--color-rose-dim)",
  },
  words: {
    fg: "var(--color-green)",
    pillBg: "var(--color-green-dim)",
    iconBg: "rgba(42,138,94,.15)",
    dim: "var(--color-green-dim)",
  },
  review: {
    fg: "var(--color-amber)",
    pillBg: "var(--color-amber-dim)",
    iconBg: "rgba(180,130,50,.15)",
    dim: "var(--color-amber-dim)",
  },
};

/** Local-date → "YYYY-MM-DD" without timezone drift. */
export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Parse "YYYY-MM-DD" as a local-midnight Date (no timezone drift). */
export function fromISODate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

export function addWeeks(date: Date, n: number): Date {
  return addDays(date, n * 7);
}

/** Monday of the week containing `date`, at local midnight. */
export function getMonday(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0 = Sun … 6 = Sat
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

export function getDayDate(monday: Date, dayOfWeek: DayOfWeek): Date {
  return addDays(monday, dayOfWeek);
}

/** "Jun 2 – Jun 8" */
export function formatWeekRange(monday: Date): string {
  const end = getDayDate(monday, 6);
  const fmt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  });
  return `${fmt.format(monday)} – ${fmt.format(end)}`;
}

/**
 * Validate a week sent by the client and return its bounds [start, end).
 * Accepts only a real "YYYY-MM-DD" date that is a Monday; anything else is
 * null. Uses UTC arithmetic so the result never depends on the server's
 * timezone or DST.
 */
export function parseWeekStart(
  value: unknown,
): { start: string; end: string } | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  // Impossible dates roll over (Feb 30 → Mar 2), so they don't round-trip.
  if (date.toISOString().slice(0, 10) !== value) return null;
  if (date.getUTCDay() !== 1) return null;

  date.setUTCDate(date.getUTCDate() + 7);
  return { start: value, end: date.toISOString().slice(0, 10) };
}
