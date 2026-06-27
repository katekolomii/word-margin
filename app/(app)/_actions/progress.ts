"use server";

import { revalidatePath } from "next/cache";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb, isFirebaseConfigured } from "@/lib/firebase/admin";
import { getUser } from "@/lib/firebase/auth";

export type Skill = "writing" | "speaking" | "reading" | "listening";

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function yesterdayUtc(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Record one completed skill session. Increments totalTasks and totalMinutes
 * in learning_stats, updates the daily study_days entry, and advances the
 * streak counter. Safe to call multiple times per day — streak only advances
 * on the first call each day.
 */
export async function recordSession(skill: Skill, minutes: number): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const user = await getUser();
  if (!user) return;

  const today = todayUtc();
  const yesterday = yesterdayUtc();
  const db = adminDb();
  const mins = Math.max(1, Math.round(minutes));

  try {
    const statsRef = db.collection("learning_stats").doc(user.uid);
    const snap = await statsRef.get();
    const row = snap.data() ?? {};

    const lastDay = row.lastStudiedDay as string | undefined;
    const currentStreak = (row.currentStreak as number) ?? 0;

    const newStreak =
      lastDay === today ? currentStreak
      : lastDay === yesterday ? currentStreak + 1
      : 1;

    await Promise.all([
      statsRef.set(
        {
          totalTasks: FieldValue.increment(1),
          totalMinutes: FieldValue.increment(mins),
          currentStreak: newStreak,
          lastStudiedDay: today,
          updatedAt: new Date().toISOString(),
        },
        { merge: true },
      ),
      db
        .collection("study_days")
        .doc(`${user.uid}_${today}`)
        .set(
          { userId: user.uid, day: today, minutes: FieldValue.increment(mins), skill },
          { merge: true },
        ),
    ]);

    revalidatePath("/");
  } catch {
    // Never break the skill flow on a stats write failure
  }
}
