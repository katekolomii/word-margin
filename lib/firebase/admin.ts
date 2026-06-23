import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

/**
 * Firebase Admin SDK setup. Runs only on the server (Node runtime — never Edge).
 * The Admin SDK has full database access and **bypasses Firestore Security
 * Rules**, so every caller here must first establish the signed-in user via
 * `getUser()` (see ./auth) and scope all queries by that uid. The rules in
 * firebase/firestore.rules are a defence-in-depth layer for any direct client
 * access, not the primary gate.
 */

/** True when Firebase is usable — real Admin credentials or local emulators. */
export function isFirebaseConfigured(): boolean {
  if (process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    return Boolean(
      process.env.FIREBASE_PROJECT_ID && process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    );
  }
  return Boolean(
    process.env.FIREBASE_PROJECT_ID &&
      process.env.FIREBASE_CLIENT_EMAIL &&
      process.env.FIREBASE_PRIVATE_KEY,
  );
}

export function isFirebaseEmulator(): boolean {
  return Boolean(process.env.FIREBASE_AUTH_EMULATOR_HOST);
}

let cached: App | null = null;

function getAdminApp(): App {
  if (cached) return cached;

  if (isFirebaseEmulator()) {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    if (!projectId) {
      throw new Error("FIREBASE_PROJECT_ID is required when using Firebase emulators.");
    }
    cached = getApps()[0] ?? initializeApp({ projectId });
    return cached;
  }

  if (!isFirebaseConfigured()) {
    throw new Error("Firebase Admin is not configured.");
  }
  cached =
    getApps()[0] ??
    initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: parsePrivateKey(process.env.FIREBASE_PRIVATE_KEY),
      }),
    });
  return cached;
}

/**
 * Normalize the service-account private key across hosting environments.
 * Vercel (and some shells) can store the value with its wrapping quotes left
 * literal, which prepends a `"` to the PEM header and makes OpenSSL fail with
 * `DECODER routines::unsupported`. Strip wrapping quotes, then turn escaped
 * "\n" sequences into real newlines (no-op if the key is already multiline).
 */
function parsePrivateKey(raw: string | undefined): string {
  let key = (raw ?? "").trim();
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1);
  }
  return key.replace(/\\n/g, "\n");
}

export function adminAuth(): Auth {
  return getAuth(getAdminApp());
}

export function adminDb(): Firestore {
  return getFirestore(getAdminApp());
}
