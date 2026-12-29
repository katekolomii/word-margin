import "server-only";
import { adminAuth, adminDb } from "@/lib/firebase/admin";

/**
 * Every place user data is stored. Add new per-user collections here, or
 * deleted accounts will leave data behind. `ai_response_cache` and
 * `transcript_cache` are shared between users and hold no user id.
 */

/** Documents that name their owner in a `userId` field. */
const OWNED_COLLECTIONS = [
  "vocab_words",
  "planner_activities",
  "planner_targets",
  "planner_weeks",
  "study_days",
  "tasks_completed",
];

/** Documents whose id is derived from the uid. */
function documentPaths(uid: string): string[] {
  return [
    `rate_limits/${uid}_ai`,
    `rate_limits/${uid}_transcript`,
    `rate_limits/${uid}_speaking`,
    `vocab_categories/${uid}`,
    `learning_stats/${uid}`,
    `profiles/${uid}`,
  ];
}

/** Under Firestore's limit of 500 writes per batch. */
const BATCH_SIZE = 400;

/** Delete all of one user's Firestore data. Safe to run again after a failure. */
export async function deleteUserData(uid: string): Promise<void> {
  const db = adminDb();

  for (const collection of OWNED_COLLECTIONS) {
    const page = db
      .collection(collection)
      .where("userId", "==", uid)
      .select() // ids only
      .limit(BATCH_SIZE);
    for (let snap = await page.get(); !snap.empty; snap = await page.get()) {
      const batch = db.batch();
      for (const doc of snap.docs) batch.delete(doc.ref);
      await batch.commit();
    }
  }

  const batch = db.batch();
  for (const path of documentPaths(uid)) batch.delete(db.doc(path));
  await batch.commit();
}

function isUserNotFound(e: unknown): boolean {
  return (e as { code?: string } | null)?.code === "auth/user-not-found";
}

/** Whether the Firebase sign-in still exists. A session cookie can outlive it. */
export async function signInExists(uid: string): Promise<boolean> {
  try {
    await adminAuth().getUser(uid);
    return true;
  } catch (e) {
    if (isUserNotFound(e)) return false;
    throw e;
  }
}

/** Delete the Firebase sign-in. Already deleted counts as success. */
export async function deleteSignIn(uid: string): Promise<void> {
  try {
    await adminAuth().deleteUser(uid);
  } catch (e) {
    if (!isUserNotFound(e)) throw e;
  }
}
