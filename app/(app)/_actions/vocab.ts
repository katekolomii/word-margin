"use server";

import { revalidatePath } from "next/cache";
import { adminDb, isFirebaseConfigured } from "@/lib/firebase/admin";
import { getUser } from "@/lib/firebase/auth";
import type { VocabStatus, VocabSrs } from "@/lib/vocab";
import { defaultSrs, srsToStatus } from "@/lib/flashcards/srs";

export type ActionResult = { ok: boolean; error?: string };

export type NewWord = {
  word: string;
  pos: string;
  definition: string;
  status: VocabStatus;
  tags?: string[];
};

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

/** Insert a new saved word for the signed-in user. */
export async function addWord(input: NewWord): Promise<ActionResult> {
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
    await adminDb().collection("vocab_words").add({
      userId: user.uid,
      word,
      pos,
      definition,
      status: input.status,
      level: "B2",
      tags: cleanTags(input.tags),
      createdAt: new Date().toISOString(),
      srs: defaultSrs(),
    });
    revalidatePath("/");
    revalidatePath("/words");
    revalidatePath("/review");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not save word." };
  }
}

/** Update a word's learning status (new → reviewing → mastered). */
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
    await ref.update({ status });
    revalidatePath("/");
    revalidatePath("/words");
    revalidatePath("/review");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not update word." };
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

/** Update spaced-repetition fields after an Anki-style review. */
export async function updateWordSrs(
  id: string,
  srs: VocabSrs,
): Promise<ActionResult> {
  if (!isFirebaseConfigured()) {
    return { ok: false, error: "Connect Firebase to save review progress." };
  }
  const user = await getUser();
  if (!user) return { ok: false, error: "You must be signed in to save progress." };

  const status = srsToStatus(srs.interval, srs.repetitions);

  try {
    const ref = adminDb().collection("vocab_words").doc(id);
    const snap = await ref.get();
    if (!snap.exists || snap.data()?.userId !== user.uid) {
      return { ok: false, error: "Word not found." };
    }
    await ref.update({ srs, status });
    revalidatePath("/");
    revalidatePath("/words");
    revalidatePath("/review");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not save review progress." };
  }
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
