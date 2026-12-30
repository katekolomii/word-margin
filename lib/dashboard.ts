import { adminDb } from "@/lib/firebase/admin";
import { requireUser } from "@/lib/firebase/auth";
import { SECTIONS, addDays, getMonday, toISODate } from "@/lib/planner";

export type DashboardStats = {
  completed: number;
  hours: number;
  wordsSaved: number;
  wordsThisWeek: number;
  streak: number;
};

/** `count` is the tasks completed that day; `level` is how full its bar is, 0–1. */
export type WeeklyBar = { day: string; level: number; count: number };

export type WeeklyActivity = {
  bars: WeeklyBar[];
  percentComplete: number;
  rangeLabel: string;
};

/**
 * Design-reference numbers, shown ONLY in the local-dev preview (Firebase not
 * configured). A real signed-in user always sees their own data,
 * which starts at zero on a fresh account and grows as tasks get completed.
 */
const FALLBACK_STATS: DashboardStats = {
  completed: 15,
  hours: 29,
  wordsSaved: 42,
  wordsThisWeek: 8,
  streak: 14,
};

const FALLBACK_WEEKLY: WeeklyActivity = {
  bars: [
    { day: "Mon", level: 0.6, count: 3 },
    { day: "Tue", level: 1, count: 5 },
    { day: "Wed", level: 0.2, count: 1 },
    { day: "Thu", level: 0.8, count: 4 },
    { day: "Fri", level: 0.8, count: 4 },
    { day: "Sat", level: 1, count: 5 },
    { day: "Sun", level: 0, count: 0 },
  ],
  percentComplete: 64,
  rangeLabel: "May 27 – Jun 3",
};

/** A fresh signed-in account: everything at zero. */
const ZERO_STATS: DashboardStats = {
  completed: 0,
  hours: 0,
  wordsSaved: 0,
  wordsThisWeek: 0,
  streak: 0,
};

/** Completed tasks in a single day that fill a bar to full height. */
const TASKS_FOR_FULL_BAR = 5;

/** Default weekly sessions per section when the user hasn't set targets. */
const DEFAULT_SECTION_TARGET = 3;

function isoDaysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

/** The seven days of the current (Monday-start) week, as keys + short labels. */
function currentWeek(): { monday: Date; days: { key: string; label: string }[] } {
  const monday = getMonday(new Date());
  const fmt = new Intl.DateTimeFormat("en-US", { weekday: "short" });
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(monday, i);
    return { key: toISODate(d), label: fmt.format(d) };
  });
  return { monday, days };
}

function weekRangeLabel(monday: Date): string {
  const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
  return `${fmt.format(monday)} – ${fmt.format(addDays(monday, 6))}`;
}

/**
 * Lifetime totals + words-saved counts for the three stat cards and the
 * greeting streak. New accounts read as all-zero; the design fallback is only
 * used for the unconfigured local-dev preview.
 */
export async function getStats(): Promise<DashboardStats> {
  const user = await requireUser();
  if (!user) return FALLBACK_STATS;

  try {
    const db = adminDb();
    const vocab = db.collection("vocab_words").where("userId", "==", user.uid);
    const [statSnap, totalSnap, weekSnap, tasksSnap] = await Promise.all([
      db.collection("learning_stats").doc(user.uid).get(),
      vocab.count().get(),
      vocab.where("createdAt", ">=", isoDaysAgo(7)).count().get(),
      db
        .collection("tasks_completed")
        .where("userId", "==", user.uid)
        .count()
        .get(),
    ]);

    const row = statSnap.data();

    return {
      completed: tasksSnap.data().count,
      hours: Math.round((row?.totalMinutes ?? 0) / 60),
      wordsSaved: totalSnap.data().count,
      wordsThisWeek: weekSnap.data().count,
      streak: row?.currentStreak ?? 0,
    };
  } catch {
    return ZERO_STATS;
  }
}

/**
 * This week's activity, driven by the number of completed tasks per day. A
 * fresh account shows seven empty bars at 0%; bars grow as tasks are completed
 * and the progress bar tracks completed sessions against the weekly plan.
 */
export async function getWeeklyActivity(): Promise<WeeklyActivity> {
  const user = await requireUser();
  if (!user) return FALLBACK_WEEKLY;

  const { monday, days } = currentWeek();
  const start = days[0].key;
  const end = toISODate(addDays(monday, 7));
  const rangeLabel = weekRangeLabel(monday);

  const zeroWeek: WeeklyActivity = {
    bars: days.map((d) => ({ day: d.label, level: 0, count: 0 })),
    percentComplete: 0,
    rangeLabel,
  };

  try {
    const db = adminDb();
    const [taskSnap, targetSnap] = await Promise.all([
      // userId-only query (no composite index needed); filter the week in JS.
      db.collection("tasks_completed").where("userId", "==", user.uid).get(),
      db.collection("planner_targets").where("userId", "==", user.uid).get(),
    ]);

    // Count completed tasks per day and per section within the current week.
    const perDay = new Map<string, number>();
    const perSection = new Map<string, number>();
    for (const doc of taskSnap.docs) {
      const data = doc.data() as { completedAt?: string; section?: string };
      const dayKey = String(data.completedAt ?? "").slice(0, 10);
      if (dayKey < start || dayKey >= end) continue;
      perDay.set(dayKey, (perDay.get(dayKey) ?? 0) + 1);
      const section = String(data.section ?? "");
      perSection.set(section, (perSection.get(section) ?? 0) + 1);
    }

    const bars: WeeklyBar[] = days.map((d) => {
      const count = perDay.get(d.key) ?? 0;
      return { day: d.label, level: Math.min(1, count / TASKS_FOR_FULL_BAR), count };
    });

    // Weekly plan % = completed sessions (capped per section) / total target.
    const targetMap = new Map<string, number>(
      targetSnap.docs.map((d) => [
        d.data().section as string,
        d.data().target as number,
      ]),
    );
    let done = 0;
    let goal = 0;
    for (const section of SECTIONS) {
      const target = targetMap.get(section) ?? DEFAULT_SECTION_TARGET;
      goal += target;
      done += Math.min(perSection.get(section) ?? 0, target);
    }
    const percentComplete =
      goal > 0 ? Math.min(100, Math.round((done / goal) * 100)) : 0;

    return { bars, percentComplete, rangeLabel };
  } catch {
    return zeroWeek;
  }
}
