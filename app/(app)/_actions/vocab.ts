"use server";

import { revalidatePath } from "next/cache";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb, isFirebaseConfigured } from "@/lib/firebase/admin";
import { getUser } from "@/lib/firebase/auth";
import { LEARNING_LANGUAGE } from "@/lib/languages";
import type { VocabStatus, VocabSrs } from "@/lib/vocab";
import { defaultSrs, type SrsRating } from "@/lib/flashcards/srs";
import { afterAnswer } from "@/lib/flashcards/stage";

export type ActionResult = { ok: boolean; error?: string };

export type NewWord = {
  word: string;
  pos: string;
  definition: string;
  status: VocabStatus;
  tags?: string[];
  /** Pronunciation, for example "/ˈkænəpi/". */
  phonetic?: string;
  /** A short sentence that uses the word. */
  example?: string;
};

const MAX_PHONETIC = 80;
const MAX_EXAMPLE = 300;

/** Optional text to store. An empty field is left out, and so is one that is too long: half a sentence is no example. */
function optionalField(name: "phonetic" | "example", value: unknown, max: number) {
  const text = typeof value === "string" ? value.trim() : "";
  return text && text.length <= max ? { [name]: text } : {};
}

/** Trim, de-dupe, drop empties, and cap length so tags stay tidy. */
function cleanTags(tags: string[] | undefined): string[] {
  if (!Array.isArray(tags)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of tags) {
    const tag = String(raw).trim().slice(0, 24);
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
  }
  return out.slice(0, 12);
}

/** Insert a new saved word for the signed-in user. Returns its id. */
export async function addWord(input: NewWord): Promise<ActionResult & { id?: string }> {
  if (!isFirebaseConfigured()) {
    return { ok: false, error: "Connect Firebase to save words." };
  }
  const user = await getUser();
  if (!user) return { ok: false, error: "You must be signed in to save words." };

  const word = input.word.trim();
  const definition = input.definition.trim();
  const pos = input.pos.trim() || "noun";
  if (!word || !definition) {
    return { ok: false, error: "Word and definition are required." };
  }

  try {
    const ref = await adminDb().collection("vocab_words").add({
      userId: user.uid,
      word,
      pos,
      definition,
      status: input.status,
      level: "B2",
      tags: cleanTags(input.tags),
      language: LEARNING_LANGUAGE,
      ...optionalField("phonetic", input.phonetic, MAX_PHONETIC),
      ...optionalField("example", input.example, MAX_EXAMPLE),
      createdAt: new Date().toISOString(),
      srs: defaultSrs(),
    });
    revalidatePath("/");
    revalidatePath("/words");
    revalidatePath("/review");
    return { ok: true, id: ref.id };
  } catch {
    return { ok: false, error: "Could not save word." };
  }
}

/** Set a word's stage by hand. The count of right answers starts again. */
export async function setWordStatus(
  id: string,
  status: VocabStatus,
): Promise<ActionResult> {
  if (!isFirebaseConfigured()) {
    return { ok: false, error: "Connect Firebase to update words." };
  }
  const user = await getUser();
  if (!user) return { ok: false, error: "You must be signed in to update words." };

  try {
    const ref = adminDb().collection("vocab_words").doc(id);
    const snap = await ref.get();
    if (!snap.exists || snap.data()?.userId !== user.uid) {
      return { ok: false, error: "Word not found." };
    }
    await ref.update({ status, gotItCount: FieldValue.delete(), gotItDay: FieldValue.delete() });
    revalidatePath("/");
    revalidatePath("/words");
    revalidatePath("/review");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not update word." };
  }
}

/** Move a new word to "reviewing". A word past that stage keeps its stage. */
export async function markWordReviewing(id: string): Promise<ActionResult & { status?: VocabStatus }> {
  if (!isFirebaseConfigured()) {
    return { ok: false, error: "Connect Firebase to update words." };
  }
  const user = await getUser();
  if (!user) return { ok: false, error: "You must be signed in to update words." };

  try {
    const ref = adminDb().collection("vocab_words").doc(id);
    const snap = await ref.get();
    const data = snap.data();
    if (!data || data.userId !== user.uid) return { ok: false, error: "Word not found." };
    if (data.status !== "new") return { ok: true, status: data.status };
    await ref.update({ status: "reviewing" });
    revalidatePath("/");
    revalidatePath("/words");
    revalidatePath("/review");
    return { ok: true, status: "reviewing" };
  } catch {
    return { ok: false, error: "Could not update word." };
  }
}

/** Create a standalone category (a filter that needn't have words yet). */
export async function addVocabCategory(name: string): Promise<ActionResult> {
  if (!isFirebaseConfigured()) {
    return { ok: false, error: "Connect Firebase to create categories." };
  }
  const user = await getUser();
  if (!user) return { ok: false, error: "You must be signed in." };

  const tag = String(name).trim().slice(0, 24);
  if (!tag) return { ok: false, error: "Enter a category name." };

  try {
    await adminDb()
      .collection("vocab_categories")
      .doc(user.uid)
      .set({ names: FieldValue.arrayUnion(tag) }, { merge: true });
    revalidatePath("/");
    revalidatePath("/words");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not create category." };
  }
}

/** Remove a category: drops it from the standalone list and untags any words. */
export async function deleteVocabCategory(name: string): Promise<ActionResult> {
  if (!isFirebaseConfigured()) {
    return { ok: false, error: "Connect Firebase to update categories." };
  }
  const user = await getUser();
  if (!user) return { ok: false, error: "You must be signed in." };

  try {
    const db = adminDb();
    // 1) remove from the standalone category list
    await db
      .collection("vocab_categories")
      .doc(user.uid)
      .set({ names: FieldValue.arrayRemove(name) }, { merge: true });

    // 2) untag any words carrying it (userId-only query → no composite index)
    const snap = await db
      .collection("vocab_words")
      .where("userId", "==", user.uid)
      .get();
    const batch = db.batch();
    let changed = false;
    for (const d of snap.docs) {
      const tags = (d.data().tags as string[] | undefined) ?? [];
      if (tags.includes(name)) {
        batch.update(d.ref, { tags: tags.filter((t) => t !== name) });
        changed = true;
      }
    }
    if (changed) await batch.commit();

    revalidatePath("/");
    revalidatePath("/words");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not remove category." };
  }
}

/** Replace a word's custom categories (tags). */
export async function setWordTags(
  id: string,
  tags: string[],
): Promise<ActionResult> {
  if (!isFirebaseConfigured()) {
    return { ok: false, error: "Connect Firebase to update categories." };
  }
  const user = await getUser();
  if (!user) return { ok: false, error: "You must be signed in to update words." };

  try {
    const ref = adminDb().collection("vocab_words").doc(id);
    const snap = await ref.get();
    if (!snap.exists || snap.data()?.userId !== user.uid) {
      return { ok: false, error: "Word not found." };
    }
    await ref.update({ tags: cleanTags(tags) });
    revalidatePath("/");
    revalidatePath("/words");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not update categories." };
  }
}

/**
 * Save an answer from Review. `afterAnswer` decides the word's stage. The word is
 * read and written in one step, so two devices can't count the same day twice.
 */
async function saveAnswer(id: string, gotIt: boolean, srs?: VocabSrs): Promise<ActionResult> {
  if (!isFirebaseConfigured()) {
    return { ok: false, error: "Connect Firebase to save review progress." };
  }
  const user = await getUser();
  if (!user) return { ok: false, error: "You must be signed in to save progress." };

  try {
    const db = adminDb();
    const ref = db.collection("vocab_words").doc(id);
    const found = await db.runTransaction(async (tx) => {
      const data = (await tx.get(ref)).data();
      if (!data || data.userId !== user.uid) return false;
      const next = afterAnswer(
        { status: data.status, gotItCount: data.gotItCount ?? 0, gotItDay: data.gotItDay ?? null },
        gotIt,
        // The same UTC day as the streak.
        new Date().toISOString().slice(0, 10),
      );
      tx.update(ref, {
        status: next.status,
        gotItCount: next.gotItCount,
        gotItDay: next.gotItDay ?? FieldValue.delete(),
        ...(srs && { srs }),
      });
      return true;
    });
    if (!found) return { ok: false, error: "Word not found." };
    revalidatePath("/");
    revalidatePath("/words");
    revalidatePath("/review");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not save review progress." };
  }
}

/** Save "Got it" or "Still learning" from a Classic or Reverse session. */
export async function answerWord(id: string, gotIt: boolean): Promise<ActionResult> {
  return saveAnswer(id, gotIt === true);
}

/** Save an Anki rating and when the card comes back. "Again" is a wrong answer, the other ratings are right. */
export async function rateWord(id: string, rating: SrsRating, srs: VocabSrs): Promise<ActionResult> {
  return saveAnswer(id, rating !== "again", srs);
}

/** Remove a saved word. */
export async function deleteWord(id: string): Promise<ActionResult> {
  if (!isFirebaseConfigured()) {
    return { ok: false, error: "Connect Firebase to delete words." };
  }
  const user = await getUser();
  if (!user) return { ok: false, error: "You must be signed in to delete words." };

  try {
    const ref = adminDb().collection("vocab_words").doc(id);
    const snap = await ref.get();
    if (!snap.exists || snap.data()?.userId !== user.uid) {
      return { ok: false, error: "Word not found." };
    }
    await ref.delete();
    revalidatePath("/");
    revalidatePath("/words");
    revalidatePath("/review");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not delete word." };
  }
}
