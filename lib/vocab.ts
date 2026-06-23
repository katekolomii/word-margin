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
export function normalizePos(pos: string): string {
  const p = pos.trim().toLowerCase();
  if (p === "noun" || p === "verb" || p === "adjective" || p === "adverb") return p;
  const token = p.split(/[^a-z]/)[0];
  return token || "noun";
}

/**
 * The original design seed words. Used until Firebase is configured (or the
 * user is signed out), so the page always renders something real-looking.
 */
const FALLBACK_WORDS: VocabWord[] = [
  { id: "f1", word: "sentinel", pos: "noun", def: "a guard whose job is to stand and keep watch.", status: "mastered", level: "B2" },
  { id: "f2", word: "ephemeral", pos: "adjective", def: "lasting for only a short time; transitory.", status: "new", level: "B2" },
  { id: "f3", word: "canopy", pos: "noun", def: "the upper leaf layer of a forest or woodland.", status: "reviewing", level: "B2" },
  { id: "f4", word: "wistful", pos: "adjective", def: "having a feeling of vague longing or regret.", status: "mastered", level: "B2" },
  { id: "f5", word: "austere", pos: "adjective", def: "severe in manner; without decoration or comfort.", status: "new", level: "B2" },
  { id: "f6", word: "lucid", pos: "adjective", def: "expressed clearly; easy to understand.", status: "reviewing", level: "B2" },
  { id: "f7", word: "lament", pos: "verb", def: "to express passionate grief or sorrow.", status: "mastered", level: "B2" },
  { id: "f8", word: "perennial", pos: "adjective", def: "lasting or occurring through many years.", status: "new", level: "B2" },
];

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
    return { words: FALLBACK_WORDS, total: 42, source: "fallback" };
  }

  const user = await getUser();
  if (!user) {
    return { words: FALLBACK_WORDS, total: 42, source: "fallback" };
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
    return { words: FALLBACK_WORDS, total: 42, source: "fallback" };
  }
}
