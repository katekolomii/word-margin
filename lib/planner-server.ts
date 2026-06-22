import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import { getUser } from "@/lib/firebase/auth";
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
 * empty defaults when unauthenticated so the page still renders.
 */
export async function loadPlannerWeek(
  weekStart: Date,
): Promise<PlannerWeekData> {
  const user = await getUser();
  if (!user) return { activities: [], targets: emptyTargets(), notes: "" };

  const monday = getMonday(weekStart);
  const start = toISODate(monday);
  const end = toISODate(addDays(monday, 7));

  try {
    const db = adminDb();
    const [actSnap, taskSnap, targetSnap, notesSnap] = await Promise.all([
      db
        .collection("planner_activities")
        .where("userId", "==", user.uid)
        .where("weekStart", "==", start)
        .orderBy("createdAt", "asc")
        .get(),
      db
        .collection("tasks_completed")
        .where("userId", "==", user.uid)
        .where("completedAt", ">=", start)
        .where("completedAt", "<", end)
        .get(),
      db
        .collection("planner_targets")
        .where("userId", "==", user.uid)
        .get(),
      db.collection("planner_weeks").doc(`${user.uid}_${start}`).get(),
    ]);

    const completedSections = new Set<string>();
    const completedCounts = new Map<string, number>();
    for (const doc of taskSnap.docs) {
      const section = doc.data().section as string;
      completedSections.add(section);
      completedCounts.set(section, (completedCounts.get(section) ?? 0) + 1);
    }

    const targetMap = new Map<string, number>(
      targetSnap.docs.map((d) => [
        d.data().section as string,
        d.data().target as number,
      ]),
    );

    const activities: PlannedActivity[] = actSnap.docs.map((d) => {
      const a = d.data();
      return {
        id: d.id,
        section: a.section as Section,
        dayOfWeek: a.dayOfWeek as DayOfWeek,
        weekStart: a.weekStart as string,
        completed: completedSections.has(a.section as string),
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
