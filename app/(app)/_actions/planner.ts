"use server";

import { revalidatePath } from "next/cache";
import { adminDb, isFirebaseConfigured } from "@/lib/firebase/admin";
import { getUser } from "@/lib/firebase/auth";
import { addDays, getMonday, isSection, toISODate } from "@/lib/planner";

/**
 * Record that the learner finished a skill session — called by the skill
 * screens when they reach the feedback/results stage.
 *
 * - If they planned that skill this week, the first not-yet-done activity for
 *   it gets crossed off (a `tasks_completed` doc keyed by the activity id).
 * - If nothing was planned (or every planned one is already done), an ad-hoc
 *   completion is still recorded, so unplanned practice also counts toward the
 *   home dashboard.
 */
export async function recordSkillCompletion(
  section: string,
): Promise<{ ok: boolean; completed: boolean }> {
  if (!isSection(section)) return { ok: false, completed: false };
  if (!isFirebaseConfigured()) return { ok: false, completed: false };

  const user = await getUser();
  if (!user) return { ok: false, completed: false };

  const monday = getMonday(new Date());
  const start = toISODate(monday);
  const end = toISODate(addDays(monday, 7));

  try {
    const db = adminDb();
    // Equality-only filters (no orderBy) → no composite index required.
    const [actSnap, taskSnap] = await Promise.all([
      db
        .collection("planner_activities")
        .where("userId", "==", user.uid)
        .where("weekStart", "==", start)
        .where("section", "==", section)
        .get(),
      db.collection("tasks_completed").where("userId", "==", user.uid).get(),
    ]);

    const completedIds = new Set<string>();
    for (const d of taskSnap.docs) {
      const t = d.data() as { activityId?: string; completedAt?: string };
      const day = String(t.completedAt ?? "").slice(0, 10);
      if (day < start || day >= end) continue;
      if (t.activityId) completedIds.add(t.activityId);
    }

    // Prefer crossing off a planned-but-not-yet-done activity.
    const target = actSnap.docs.find((d) => !completedIds.has(d.id));
    if (target) {
      await db.collection("tasks_completed").doc(target.id).set({
        userId: user.uid,
        activityId: target.id,
        section,
        weekStart: start,
        completedAt: new Date().toISOString(),
      });
    } else {
      // Nothing planned (or all planned already done) → ad-hoc completion.
      await db.collection("tasks_completed").add({
        userId: user.uid,
        section,
        weekStart: start,
        completedAt: new Date().toISOString(),
      });
    }

    revalidatePath("/");
    revalidatePath("/planner");
    return { ok: true, completed: true };
  } catch {
    return { ok: false, completed: false };
  }
}
