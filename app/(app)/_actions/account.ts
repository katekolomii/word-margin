"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isFirebaseConfigured } from "@/lib/firebase/admin";
import { endSession, getUser, signIn } from "@/lib/firebase/auth";
import { DELETE_CONFIRMATION } from "@/lib/account-rules";
import {
  deleteSignIn,
  deleteUserData,
  signInExists,
} from "@/lib/server/delete-account";

export type DeleteAccountState = { error: string } | null;

/** Check the password again. Returns an error message, or null when it matches. */
async function checkPassword(
  uid: string,
  email: string,
  password: string,
): Promise<string | null> {
  try {
    const { localId } = await signIn(email, password);
    return localId === uid
      ? null
      : "This email now belongs to a different account. Sign in again and retry.";
  } catch (e) {
    const message = e instanceof Error ? e.message : "";
    if (message.startsWith("Incorrect")) return "Incorrect password.";
    if (message.startsWith("Too many attempts")) return message;
    return "We couldn't check your password. Please try again.";
  }
}

/**
 * Permanently delete the signed-in user's data and sign-in. The sign-in goes
 * last, so if a step fails the learner can still sign in and try again.
 */
export async function deleteAccount(
  _prev: DeleteAccountState,
  formData: FormData,
): Promise<DeleteAccountState> {
  if (!isFirebaseConfigured()) {
    return { error: "Connect Firebase to delete your account." };
  }
  const user = await getUser();
  if (!user) return { error: "Your session has ended. Sign in again to continue." };
  if (!user.email) return { error: "This account has no email to check." };

  if (String(formData.get("confirmation") ?? "").trim() !== DELETE_CONFIRMATION) {
    return { error: `Type ${DELETE_CONFIRMATION} to confirm.` };
  }
  const password = String(formData.get("password") ?? "");
  if (!password) return { error: "Enter your password." };

  let exists: boolean;
  try {
    exists = await signInExists(user.uid);
  } catch {
    return { error: "We couldn't check your account. Please try again." };
  }

  // Already deleted, for example from another device: only the cookie is left.
  if (exists) {
    const passwordError = await checkPassword(user.uid, user.email, password);
    if (passwordError) return { error: passwordError };

    try {
      await deleteUserData(user.uid);
      await deleteSignIn(user.uid);
    } catch (e) {
      console.error("Account deletion failed", e);
      return {
        error:
          "We couldn't finish deleting your account. Some of your data may already be gone. Please try again to finish.",
      };
    }

    // Another device could still save something until the sign-in was gone, so
    // sweep once more. The account no longer exists, so a failure is only logged.
    try {
      await deleteUserData(user.uid);
    } catch (e) {
      console.error(`Final data sweep failed for deleted user ${user.uid}`, e);
    }
  }

  await endSession();
  revalidatePath("/", "layout");
  redirect("/login/account-deleted");
}
