"use server";

import { revalidatePath } from "next/cache";
import { adminDb, isFirebaseConfigured } from "@/lib/firebase/admin";
import { getUser } from "@/lib/firebase/auth";
import type { VocabStatus } from "@/lib/vocab";

export type ActionResult = { ok: boolean; error?: string };

export type NewWord = {
  word: string;
  pos: string;
  definition: string;
  status: VocabStatus;
};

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
      createdAt: new Date().toISOString(),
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
