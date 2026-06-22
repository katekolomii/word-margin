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

/** True when the Admin service-account env vars are present. */
export function isFirebaseConfigured(): boolean {
  return Boolean(
    process.env.FIREBASE_PROJECT_ID &&
      process.env.FIREBASE_CLIENT_EMAIL &&
      process.env.FIREBASE_PRIVATE_KEY,
  );
}

let cached: App | null = null;

function getAdminApp(): App {
  if (cached) return cached;
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase Admin is not configured.");
  }
  cached =
    getApps()[0] ??
    initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        // Stored in .env with literal "\n"; turn them into real newlines.
        privateKey: process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, "\n"),
      }),
    });
  return cached;
}

export function adminAuth(): Auth {
  return getAuth(getAdminApp());
}

export function adminDb(): Firestore {
  return getFirestore(getAdminApp());
}
