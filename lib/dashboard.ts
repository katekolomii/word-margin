import { adminDb, isFirebaseConfigured } from "@/lib/firebase/admin";
import { getUser } from "@/lib/firebase/auth";

export type DashboardStats = {
  completed: number;
  hours: number;
  wordsSaved: number;
  wordsThisWeek: number;
  streak: number;
};

export type BarColor = "violet" | "cobalt" | "rose" | "dim";

export type WeeklyBar = { day: string; height: number; color: BarColor };

export type WeeklyActivity = {
  bars: WeeklyBar[];
  percentComplete: number;
  rangeLabel: string;
};

/** Design-reference numbers, used until the backend tables exist. */
const FALLBACK_STATS: DashboardStats = {
  completed: 15,
  hours: 29,
  wordsSaved: 42,
  wordsThisWeek: 8,
  streak: 14,
};

const FALLBACK_WEEKLY: WeeklyActivity = {
  bars: [
    { day: "Mon", height: 52, color: "cobalt" },
    { day: "Tue", height: 78, color: "violet" },
    { day: "Wed", height: 24, color: "cobalt" },
    { day: "Thu", height: 62, color: "violet" },
    { day: "Fri", height: 68, color: "violet" },
    { day: "Sat", height: 82, color: "violet" },
    { day: "Sun", height: 0,  color: "dim" },
  ],
  percentComplete: 64,
  rangeLabel: "May 27 – Jun 3",
};

/** Bar height in px for the 90px chart; max value maps to ~82px. */
const MAX_BAR_PX = 82;

/** dim = no activity, cobalt = light day (<50% of week's peak), violet = strong day. */
function activityColor(minutes: number, max: number): BarColor {
  if (minutes === 0) return "dim";
  return minutes / max >= 0.5 ? "violet" : "cobalt";
}

function isoDaysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

function dateDaysAgo(n: number): string {
  return isoDaysAgo(n).slice(0, 10);
}

function formatUtcDate(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}

/**
 * Lifetime totals + words-saved counts for the three stat cards and the
 * greeting streak. Falls back to the design numbers when unconfigured.
 */
export async function getStats(): Promise<DashboardStats> {
  if (!isFirebaseConfigured()) return FALLBACK_STATS;

  const user = await getUser();
  if (!user) return FALLBACK_STATS;

  try {
    const db = adminDb();
    const vocab = db.collection("vocab_words").where("userId", "==", user.uid);
    const [statSnap, totalSnap, weekSnap] = await Promise.all([
      db.collection("learning_stats").doc(user.uid).get(),
      vocab.count().get(),
      vocab.where("createdAt", ">=", isoDaysAgo(7)).count().get(),
    ]);

    const wordsSaved = totalSnap.data().count;
    const wordsThisWeek = weekSnap.data().count;
    const row = statSnap.data();

    if (!row) {
      return { ...FALLBACK_STATS, wordsSaved, wordsThisWeek };
    }

    return {
      completed: row.totalTasks ?? FALLBACK_STATS.completed,
      hours: Math.round((row.totalMinutes ?? 0) / 60),
      wordsSaved,
      wordsThisWeek,
      streak: row.currentStreak ?? FALLBACK_STATS.streak,
    };
  } catch {
    return FALLBACK_STATS;
  }
}

/**
 * The last 7 days of study minutes, scaled to bar heights, plus the weekly
 * goal completion percentage and a formatted date range.
 */
export async function getWeeklyActivity(): Promise<WeeklyActivity> {
  if (!isFirebaseConfigured()) return FALLBACK_WEEKLY;

  const user = await getUser();
  if (!user) return FALLBACK_WEEKLY;

  try {
    const db = adminDb();
    const [daysSnap, statSnap] = await Promise.all([
      db
        .collection("study_days")
        .where("userId", "==", user.uid)
        .where("day", ">=", dateDaysAgo(6))
        .orderBy("day", "asc")
        .get(),
      db.collection("learning_stats").doc(user.uid).get(),
    ]);

    const days = daysSnap.docs.map(
      (d) => d.data() as { day: string; minutes: number },
    );
    if (days.length === 0) return FALLBACK_WEEKLY;

    const max = Math.max(...days.map((d) => d.minutes), 1);
    const weekdayFmt = new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      timeZone: "UTC",
    });

    const bars: WeeklyBar[] = days.map((d) => ({
      day: weekdayFmt.format(formatUtcDate(d.day)),
      height: Math.round((d.minutes / max) * MAX_BAR_PX),
      color: activityColor(d.minutes, max),
    }));

    const totalMinutes = days.reduce((sum, d) => sum + d.minutes, 0);
    const goal =
      statSnap.data()?.weeklyGoalMinutes || Math.max(totalMinutes, 1);
    const percentComplete = Math.min(100, Math.round((totalMinutes / goal) * 100));

    const rangeFmt = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
    const rangeLabel = `${rangeFmt.format(formatUtcDate(days[0].day))} – ${rangeFmt.format(
      formatUtcDate(days[days.length - 1].day),
    )}`;

    return { bars, percentComplete, rangeLabel };
  } catch {
    return FALLBACK_WEEKLY;
  }
}
