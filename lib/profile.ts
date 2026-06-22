import { adminDb } from "@/lib/firebase/admin";
import { getUser } from "@/lib/firebase/auth";

export type Profile = { name: string; level: string };

const FALLBACK: Profile = { name: "Katia", level: "B2" };

/**
 * The signed-in user's profile (name + CEFR level). Falls back to a default
 * when unauthenticated or unconfigured so the UI always has something to show.
 */
export async function getProfile(): Promise<Profile> {
  const user = await getUser();
  if (!user) return FALLBACK;

  try {
    const snap = await adminDb().collection("profiles").doc(user.uid).get();
    const data = snap.data();
    return {
      name: data?.name || user.email?.split("@")[0] || "there",
      level: data?.level || "B2",
    };
  } catch {
    return { name: user.email?.split("@")[0] || "there", level: "B2" };
  }
}
