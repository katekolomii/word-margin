"use server";

import { revalidatePath } from "next/cache";
import { adminDb, isFirebaseConfigured } from "@/lib/firebase/admin";
import { getUser } from "@/lib/firebase/auth";
import { LEVELS } from "@/lib/data/topics";
import { parseName } from "@/lib/account-rules";

export type ProfileState = { error?: string; message?: string } | null;

/**
 * Update the signed-in user's proficiency level. The uid is taken from the
 * verified session (`getUser`), never from the request body.
 */
export async function updateLevel(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  if (!isFirebaseConfigured()) {
    return { error: "Connect Firebase to update your level." };
  }
  const user = await getUser();
  if (!user) return { error: "You must be signed in to update your level." };

  const level = String(formData.get("level") ?? "");
  if (!(LEVELS as string[]).includes(level)) {
    return { error: "Please choose a valid level." };
  }

  try {
    await adminDb()
      .collection("profiles")
      .doc(user.uid)
      .set({ level }, { merge: true });
  } catch {
    return { error: "Could not update your level. Please try again." };
  }

  revalidatePath("/", "layout");
  return { message: "Level updated." };
}

/** Update the signed-in user's display name. */
export async function updateName(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  if (!isFirebaseConfigured()) {
    return { error: "Connect Firebase to update your name." };
  }
  const user = await getUser();
  if (!user) return { error: "You must be signed in to update your name." };

  const { name, error } = parseName(String(formData.get("name") ?? ""));
  if (error) return { error };

  try {
    await adminDb()
      .collection("profiles")
      .doc(user.uid)
      .set({ name }, { merge: true });
  } catch {
    return { error: "Could not update your name. Please try again." };
  }

  revalidatePath("/", "layout");
  return { message: "Name updated." };
}
