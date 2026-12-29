import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import { requireUser } from "@/lib/firebase/auth";
import {
  SECTIONS,
  toISODate,
  getMonday,
  addDays,
  type PlannedActivity,
  type WeeklyTarget,
  type DayOfWeek,
  type Section,
} from "@/lib/planner";

export type PlannerWeekData = {
  activities: PlannedActivity[];
  targets: WeeklyTarget[];
  notes: string;
};

const emptyTargets = (): WeeklyTarget[] =>
  SECTIONS.map((section) => ({ section, target: 3, completed: 0 }));

/**
 * Server-side initial load for a planner week. Used by the page for SSR; the
 * client refetches via the API routes when navigating between weeks. Returns
 * empty defaults when Firebase isn't configured; redirects to /login without a
 * session.
 */
export async function loadPlannerWeek(
  weekStart: Date,
): Promise<PlannerWeekData> {
  const user = await requireUser();
  if (!user) return { activities: [], targets: emptyTargets(), notes: "" };

  const monday = getMonday(weekStart);
  const start = toISODate(monday);
  const end = toISODate(addDays(monday, 7));

  try {
    const db = adminDb();
    const [actSnap, taskSnap, targetSnap, notesSnap] = await Promise.all([
      // No orderBy → avoids a composite index; we sort by createdAt in JS.
      db
        .collection("planner_activities")
        .where("userId", "==", user.uid)
        .where("weekStart", "==", start)
        .get(),
      // userId-only query (no composite index needed); filter the week in JS.
      db.collection("tasks_completed").where("userId", "==", user.uid).get(),
      db
        .collection("planner_targets")
        .where("userId", "==", user.uid)
        .get(),
      db.collection("planner_weeks").doc(`${user.uid}_${start}`).get(),
    ]);

    const completedIds = new Set<string>();
    const completedCounts = new Map<string, number>();
    for (const doc of taskSnap.docs) {
      const t = doc.data() as {
        activityId?: string;
        section?: string;
        completedAt?: string;
      };
      const dayKey = String(t.completedAt ?? "").slice(0, 10);
      if (dayKey < start || dayKey >= end) continue;
      if (t.activityId) completedIds.add(t.activityId);
      const section = String(t.section ?? "");
      completedCounts.set(section, (completedCounts.get(section) ?? 0) + 1);
    }

    const targetMap = new Map<string, number>(
      targetSnap.docs.map((d) => [
        d.data().section as string,
        d.data().target as number,
      ]),
    );

    const activities: PlannedActivity[] = actSnap.docs
      .sort((a, b) =>
        String(a.data().createdAt ?? "").localeCompare(
          String(b.data().createdAt ?? ""),
        ),
      )
      .map((d) => {
        const a = d.data();
        return {
          id: d.id,
          section: a.section as Section,
          dayOfWeek: a.dayOfWeek as DayOfWeek,
          weekStart: a.weekStart as string,
          completed: completedIds.has(d.id),
        };
      });

    const targets: WeeklyTarget[] = SECTIONS.map((section) => ({
      section,
      target: targetMap.get(section) ?? 3,
      completed: completedCounts.get(section) ?? 0,
    }));

    return { activities, targets, notes: notesSnap.data()?.notes ?? "" };
  } catch {
    return { activities: [], targets: emptyTargets(), notes: "" };
  }
}
