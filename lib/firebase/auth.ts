import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { appBaseUrl } from "./app-url";
import { adminAuth, isFirebaseConfigured } from "./admin";
import { SESSION_COOKIE } from "./constants";

/**
 * Session-cookie auth on top of Firebase. Sign-in/up verifies the password
 * against the Identity Toolkit REST API (server-side, so credentials never
 * round-trip through the client), then exchanges the resulting ID token for a
 * long-lived session cookie via the Admin SDK. `getUser()` is the single source
 * of truth for "who is making this request" — always derive the uid from here,
 * never from the request body.
 */

const SESSION_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

export type AuthUser = {
  uid: string;
  email: string | null;
  name: string | null;
};

/**
 * The signed-in user, verified from the session cookie. Null when signed out.
 * Also asks Firebase whether the session was revoked or the account deleted, so
 * another device can't write data back after deletion. That is one Auth lookup,
 * shared through `cache()` by everything rendering the same page.
 */
export const getUser = cache(async (): Promise<AuthUser | null> => {
  // Read cookies first so pages always render per request. Otherwise a build
  // without Firebase env vars would bake the demo preview into static HTML.
  const session = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!isFirebaseConfigured() || !session) return null;
  try {
    const decoded = await adminAuth().verifySessionCookie(session, true);
    return {
      uid: decoded.uid,
      email: decoded.email ?? null,
      name: (decoded.name as string | undefined) ?? null,
    };
  } catch {
    return null;
  }
});

/**
 * The signed-in user for pages and their data loaders; sends everyone else to
 * /login. Null only when Firebase isn't configured (the local demo preview).
 * Every loader calls this because layouts don't re-render on client navigation.
 * `redirect()` throws, so call it outside try/catch. API routes and server
 * actions should use `getUser()` and return an error instead.
 */
export async function requireUser(): Promise<AuthUser | null> {
  const user = await getUser();
  if (!user && isFirebaseConfigured()) redirect("/login");
  return user;
}

const IDENTITY_TOOLKIT = "https://identitytoolkit.googleapis.com/v1/accounts";

function identityToolkitBase(): string {
  const host = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  if (host) {
    return `http://${host}/identitytoolkit.googleapis.com/v1/accounts`;
  }
  return IDENTITY_TOOLKIT;
}

function apiKey(): string {
  const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!key) throw new Error("NEXT_PUBLIC_FIREBASE_API_KEY is not set.");
  return key;
}

/** Turn a Firebase REST error code into a user-facing message. */
function authErrorMessage(code: string): string {
  if (code.startsWith("WEAK_PASSWORD")) {
    return "Password must be at least 6 characters.";
  }
  // Some codes carry details, such as "TOO_MANY_ATTEMPTS_TRY_LATER : Access to…".
  switch (code.split(" ")[0]) {
    case "EMAIL_EXISTS":
      return "An account with that email already exists.";
    case "INVALID_LOGIN_CREDENTIALS":
    case "INVALID_PASSWORD":
    case "EMAIL_NOT_FOUND":
      return "Incorrect email or password.";
    case "INVALID_EMAIL":
      return "That email address looks invalid.";
    case "EXPIRED_OOB_CODE":
      return "This reset link has expired. Request a new one.";
    case "INVALID_OOB_CODE":
      return "This reset link is invalid. Request a new one.";
    case "TOO_MANY_ATTEMPTS_TRY_LATER":
      return "Too many attempts. Please try again later.";
    default:
      return "Authentication failed. Please try again.";
  }
}

type IdpResponse = { idToken: string; localId: string; email: string };

async function identityToolkit(
  action: "signInWithPassword" | "signUp",
  email: string,
  password: string,
): Promise<IdpResponse> {
  const res = await fetch(`${identityToolkitBase()}:${action}?key=${apiKey()}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(authErrorMessage(data?.error?.message ?? ""));
  }
  return data as IdpResponse;
}

/** Verify email + password, returning a fresh ID token. Throws on bad creds. */
export function signIn(email: string, password: string): Promise<IdpResponse> {
  return identityToolkit("signInWithPassword", email, password);
}

/**
 * Send a password-reset email via Identity Toolkit. Throws on a genuine API
 * error; the caller decides how much to reveal (we keep the UI neutral so an
 * attacker can't probe which emails have accounts).
 */
export async function sendPasswordReset(email: string): Promise<void> {
  const res = await fetch(
    `${identityToolkitBase()}:sendOobCode?key=${apiKey()}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requestType: "PASSWORD_RESET",
        email,
        continueUrl: `${appBaseUrl()}/reset-password`,
      }),
    },
  );
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(authErrorMessage(data?.error?.message ?? ""));
  }
}

/** Validate a password-reset code from the email link and return the account email. */
export async function verifyPasswordResetCode(
  oobCode: string,
): Promise<{ email: string }> {
  const res = await fetch(
    `${identityToolkitBase()}:resetPassword?key=${apiKey()}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ oobCode }),
    },
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(authErrorMessage(data?.error?.message ?? ""));
  }
  return { email: String(data.email ?? "") };
}

/** Apply a new password using the code from the reset email. */
export async function completePasswordReset(
  oobCode: string,
  newPassword: string,
): Promise<void> {
  const res = await fetch(
    `${identityToolkitBase()}:resetPassword?key=${apiKey()}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ oobCode, newPassword }),
    },
  );
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(authErrorMessage(data?.error?.message ?? ""));
  }
}

/** Create an account, returning an ID token + the new uid (localId). */
export function signUp(email: string, password: string): Promise<IdpResponse> {
  return identityToolkit("signUp", email, password);
}

/** Exchange a fresh ID token for a session cookie and store it. */
export async function startSession(idToken: string): Promise<void> {
  const sessionCookie = await adminAuth().createSessionCookie(idToken, {
    expiresIn: SESSION_MAX_AGE_MS,
  });
  (await cookies()).set(SESSION_COOKIE, sessionCookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_MS / 1000,
  });
}

/** Clear the session cookie. */
export async function endSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
