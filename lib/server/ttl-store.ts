import "server-only";
import { Timestamp } from "firebase-admin/firestore";
import { adminDb, isFirebaseConfigured } from "@/lib/firebase/admin";

type Stored<T> = { value: T; expiresAt: number };

/**
 * In Firestore `expiresAt` is a Timestamp: automatic deletion (a TTL policy)
 * ignores any other type. Entries written before that hold a number.
 */
type StoredDoc<T> = { value: T; expiresAt: Timestamp | number };

const memory = new Map<string, Stored<unknown>>();

function memKey(collection: string, id: string): string {
  return `${collection}:${id}`;
}

/** Read a TTL entry from memory, then Firestore when configured. */
export async function getTtlEntry<T>(collection: string, id: string): Promise<T | null> {
  const key = memKey(collection, id);
  const cached = memory.get(key) as Stored<T> | undefined;
  if (cached) {
    if (cached.expiresAt > Date.now()) return cached.value;
    memory.delete(key);
  }

  if (!isFirebaseConfigured()) return null;

  try {
    const snap = await adminDb().collection(collection).doc(id).get();
    if (!snap.exists) return null;
    const { value, expiresAt } = snap.data() as StoredDoc<T>;
    const entry: Stored<T> = {
      value,
      expiresAt: typeof expiresAt === "number" ? expiresAt : expiresAt.toMillis(),
    };
    if (entry.expiresAt <= Date.now()) return null;
    memory.set(key, entry);
    return value;
  } catch {
    return null;
  }
}

/** Persist a TTL entry to memory and Firestore (best-effort). */
export async function setTtlEntry<T>(
  collection: string,
  id: string,
  value: T,
  ttlMs: number,
): Promise<void> {
  const entry: Stored<T> = { value, expiresAt: Date.now() + ttlMs };
  memory.set(memKey(collection, id), entry);

  if (!isFirebaseConfigured()) return;

  try {
    const doc: StoredDoc<T> = { value, expiresAt: Timestamp.fromMillis(entry.expiresAt) };
    await adminDb().collection(collection).doc(id).set(doc);
  } catch {
    /* memory cache still helps within this instance */
  }
}

type Counter = { count: number; windowStart: number };

const counterMemory = new Map<string, Counter>();

function pruneCounter(key: string, entry: Counter | undefined, windowMs: number): Counter {
  const now = Date.now();
  if (!entry || now - entry.windowStart >= windowMs) {
    return { count: 0, windowStart: now };
  }
  return entry;
}

/**
 * Increment a per-key counter inside a fixed window. Returns whether the call
 * is allowed. Uses memory always; mirrors to Firestore when configured.
 */
export async function consumeWindowedCounter(
  collection: string,
  id: string,
  limit: number,
  windowMs: number,
): Promise<{ allowed: true; count: number } | { allowed: false; count: number }> {
  const key = memKey(collection, id);
  let entry = pruneCounter(key, counterMemory.get(key), windowMs);

  if (isFirebaseConfigured()) {
    try {
      const ref = adminDb().collection(collection).doc(id);
      entry = await adminDb().runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const now = Date.now();
        let data = snap.exists ? (snap.data() as Counter) : null;
        if (!data || now - data.windowStart >= windowMs) {
          data = { count: 0, windowStart: now };
        }
        data.count += 1;
        tx.set(ref, data);
        return data;
      });
      counterMemory.set(key, entry);
    } catch {
      entry.count += 1;
      counterMemory.set(key, entry);
    }
  } else {
    entry.count += 1;
    counterMemory.set(key, entry);
  }

  return entry.count <= limit ? { allowed: true, count: entry.count } : { allowed: false, count: entry.count };
}
