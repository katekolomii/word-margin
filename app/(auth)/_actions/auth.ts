"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminDb, isFirebaseConfigured } from "@/lib/firebase/admin";
import {
  endSession,
  sendPasswordReset,
  signIn,
  signUp,
  startSession,
} from "@/lib/firebase/auth";
import { normalizeLevel } from "@/lib/data/topics";

export type AuthState = { error?: string; message?: string } | null;

export async function login(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) {
    return { error: "Email and password are required." };
  }
  if (!isFirebaseConfigured()) {
    return { error: "Connect Firebase to sign in." };
  }

  try {
    const { idToken } = await signIn(email, password);
    await startSession(idToken);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Sign in failed." };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signup(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const level = normalizeLevel(String(formData.get("level") ?? ""));
  if (!email || !password) {
    return { error: "Email and password are required." };
  }
  if (password.length < 6) {
    return { error: "Password must be at least 6 characters." };
  }
  if (!isFirebaseConfigured()) {
    return { error: "Connect Firebase to create an account." };
  }

  try {
    const { idToken, localId } = await signUp(email, password);
    // Create the per-user profile + zeroed stats so the app has real
    // (empty) data to render from the first sign-in.
    const now = new Date().toISOString();
    await Promise.all([
      adminDb()
        .collection("profiles")
        .doc(localId)
        .set({ name: name || email.split("@")[0], level, createdAt: now }),
      adminDb().collection("learning_stats").doc(localId).set({
        totalTasks: 0,
        totalMinutes: 0,
        weeklyGoalMinutes: 600,
        currentStreak: 0,
        updatedAt: now,
      }),
    ]);
    await startSession(idToken);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not create account." };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function requestPasswordReset(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) {
    return { error: "Enter your email address." };
  }
  if (!isFirebaseConfigured()) {
    return { error: "Connect Firebase to reset your password." };
  }

  // Always respond the same way whether or not the email has an account, so
  // the form can't be used to discover which addresses are registered.
  try {
    await sendPasswordReset(email);
  } catch {
    // Swallow — the neutral message below is returned regardless.
  }
  return {
    message: "If that email has an account, a reset link is on its way.",
  };
}

export async function signOut() {
  await endSession();
  revalidatePath("/", "layout");
  redirect("/login");
}
