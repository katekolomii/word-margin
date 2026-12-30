import { adminDb } from "@/lib/firebase/admin";
import { requireUser } from "@/lib/firebase/auth";
import { DEFAULT_LANGUAGE } from "@/lib/languages";

export type VocabStatus = "mastered" | "new" | "reviewing";

/** A learner's saved words, by lowercase word. */
export type SavedWordMap = Record<string, { id: string; status: VocabStatus }>;

export function savedWordMap(words: Pick<VocabWord, "id" | "word" | "status">[]): SavedWordMap {
  return Object.fromEntries(words.map(({ id, word, status }) => [word.toLowerCase(), { id, status }]));
}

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
  /** User-defined categories used for filtering in the vocabulary browser. */
  tags: string[];
  /** Short language code, such as "en". */
  language: string;
  /** Empty when it wasn't saved with the word. */
  phonetic: string;
  /** Empty when it wasn't saved with the word. */
  example: string;
  srs?: VocabSrs;
};

export type VocabResult = {
  words: VocabWord[];
  total: number;
  /** Where the data came from — useful for surfacing setup state in the UI. */
  source: "firestore" | "fallback";
};

// Every user starts with an empty vocabulary. When Firebase isn't configured
// or the query fails, we return zero words (not seeded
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
  tags?: string[];
  language?: string;
  phonetic?: string;
  example?: string;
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
 * Fetch the signed-in user's saved vocabulary. Returns an empty list when
 * Firebase isn't configured or the query fails; redirects to /login without a
 * session.
 */
export async function getVocabWords(): Promise<VocabResult> {
  const user = await requireUser();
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
        tags: Array.isArray(r.tags) ? r.tags : [],
        language: r.language || DEFAULT_LANGUAGE,
        phonetic: r.phonetic ?? "",
        example: r.example ?? "",
        srs: mapSrs(r.srs),
      };
    });

    return { words, total: words.length, source: "firestore" };
  } catch {
    return EMPTY_RESULT;
  }
}

/**
 * The signed-in user's standalone categories — ones they created via the "+"
 * button, which may not be attached to any word yet. Word tags are merged with
 * these in the UI to build the filter chips.
 */
export async function getVocabCategories(): Promise<string[]> {
  const user = await requireUser();
  if (!user) return [];

  try {
    const snap = await adminDb()
      .collection("vocab_categories")
      .doc(user.uid)
      .get();
    const names = snap.data()?.names;
    return Array.isArray(names)
      ? names.filter((n): n is string => typeof n === "string")
      : [];
  } catch {
    return [];
  }
}
