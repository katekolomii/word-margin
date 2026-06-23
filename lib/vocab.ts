import { adminDb, isFirebaseConfigured } from "@/lib/firebase/admin";
import { getUser } from "@/lib/firebase/auth";

export type VocabStatus = "mastered" | "new" | "reviewing";

export type VocabSrs = {
  interval: number;
  ease: number;
  repetitions: number;
  dueAt: string;
};

export type VocabWord = {
  id: string;
  word: string;
  pos: string;
  def: string;
  status: VocabStatus;
  level: string;
  srs?: VocabSrs;
};

export type VocabResult = {
  words: VocabWord[];
  total: number;
  /** Where the data came from — useful for surfacing setup state in the UI. */
  source: "firestore" | "fallback";
};

/** Normalize AI part-of-speech labels for storage in vocab_words. */
// Re-exported from the pure module so client components can import it without
// dragging this server-only file (Firebase Admin / next/headers) into the bundle.
export { normalizePos } from "./vocab-format";

// Every user starts with an empty vocabulary. When Firebase isn't configured,
// the user is signed out, or the query fails, we return zero words (not seeded
// demo content) so the default state is genuinely empty. `source: "fallback"`
// still drives the "sign in to save" hint without inventing fake data.
const EMPTY_RESULT: VocabResult = { words: [], total: 0, source: "fallback" };

/** Shape of a stored vocab_words document. */
type VocabDoc = {
  word: string;
  pos: string;
  definition: string;
  status: VocabStatus;
  level: string;
  srs?: VocabSrs;
};

function mapSrs(raw: VocabDoc["srs"]): VocabSrs | undefined {
  if (!raw || typeof raw.dueAt !== "string") return undefined;
  return {
    interval: Number(raw.interval) || 0,
    ease: Number(raw.ease) || 2.5,
    repetitions: Number(raw.repetitions) || 0,
    dueAt: raw.dueAt,
  };
}

/**
 * Fetch the signed-in user's saved vocabulary for the home page. Falls back to
 * the seed list when Firebase isn't configured, the user is signed out, or the
 * query fails, so the page never breaks while the backend is being set up.
 */
export async function getVocabWords(): Promise<VocabResult> {
  if (!isFirebaseConfigured()) {
    return EMPTY_RESULT;
  }

  const user = await getUser();
  if (!user) {
    return EMPTY_RESULT;
  }

  try {
    const snap = await adminDb()
      .collection("vocab_words")
      .where("userId", "==", user.uid)
      .orderBy("createdAt", "asc")
      .get();

    const words: VocabWord[] = snap.docs.map((d) => {
      const r = d.data() as VocabDoc;
      return {
        id: d.id,
        word: r.word,
        pos: r.pos,
        def: r.definition,
        status: r.status,
        level: r.level,
        srs: mapSrs(r.srs),
      };
    });

    return { words, total: words.length, source: "firestore" };
  } catch {
    return EMPTY_RESULT;
  }
}
