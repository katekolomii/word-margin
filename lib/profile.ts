import { adminDb } from "@/lib/firebase/admin";
import { requireUser } from "@/lib/firebase/auth";

export type Profile = { name: string; level: string };

const FALLBACK: Profile = { name: "Katia", level: "B2" };

/**
 * The signed-in user's profile (name + CEFR level). The demo profile is only
 * used when Firebase isn't configured; without a session this redirects to /login.
 */
export async function getProfile(): Promise<Profile> {
  const user = await requireUser();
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
