import type { AiInput } from "@/lib/ai/requests";
import { AI_LIMITS, trimTo } from "@/lib/ai/limits";
import { parseQuiz } from "./quiz";

// Client-side AI helpers for the skill screens. Each calls the server route
// /api/ai/complete and returns `{ ok: false, error }` when AI isn't configured
// (no GROQ_API_KEY or ANTHROPIC_API_KEY), a limit is hit, the call fails or the
// reply is malformed. Screens show that error; never substitute made-up content.

export type AiResult<T> = { ok: true; data: T } | { ok: false; error: string };

export type WordData = {
  pos: string;
  phonetic: string;
  definition: string;
  example: string;
};

export type WordSelection = {
  word: string;
  sentence: string;
  loading: boolean;
  data: WordData | null;
  error?: string;
};

export type QuizQuestion = {
  q: string;
  options: string[];
  correct: number;
  level: string;
  /** CEFR comprehension type (fact, cause_effect, …) when available. */
  type?: string;
  /** Optional rationale shown after answering (legacy fallback content only). */
  why?: string;
};

export type TutorMessage = { role: "tutor" | "user"; text: string };

export type Correction = { mistake: string; correction: string; why: string };

export type VocabNote = {
  word_or_phrase: string;
  feedback: string;
  try_instead: string;
  why: string;
};

export type FlowIssue = {
  location: string;
  problem: string;
  how_to_fix: string;
};

export type WritingFeedback = {
  score: number;
  message: string;
  grammar: Correction[];
  vocabulary: VocabNote[];
  flow: {
    big_picture: string;
    what_works: string;
    where_you_lose_me: FlowIssue[];
    transitions: string;
    paragraph_level: string;
    reader_experience: string;
  } | null;
  what_you_nailed: string[];
};

class AiRequestError extends Error {
  readonly status: number;
  readonly detail?: string;
  readonly notConfigured: boolean;
  constructor(status: number, detail?: string) {
    super(detail || `AI unavailable (${status})`);
    this.status = status;
    this.detail = detail;
    this.notConfigured = status === 503 && /not configured/i.test(detail ?? "");
  }
}

/** Ask the server AI route, which builds the prompt. Throws when AI is unavailable. */
async function aiComplete(input: AiInput): Promise<string> {
  const res = await fetch("/api/ai/complete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => null);
    throw new AiRequestError(res.status, str(detail?.error) || undefined);
  }
  const data = await res.json();
  if (typeof data.text !== "string") throw new Error("Bad AI response");
  return data.text;
}

/** What to tell the learner when a call fails. `general` covers everything but
 *  the cases where simply trying again now can't help. */
function aiFailureMessage(e: unknown, general: string): string {
  if (e instanceof AiRequestError) {
    if (e.status === 429) {
      return e.detail ?? "You've reached the AI usage limit for now. Please try again later.";
    }
    if (e.status === 413 && e.detail) return e.detail;
    if (e.notConfigured) return "AI is not configured, so this feature isn't available.";
    if (e.status === 401) return "Your session has expired. Please sign in again.";
  }
  return general;
}

/** Parse a model's JSON reply, tolerating a markdown code fence. Throws if invalid. */
function parseModelJSON(raw: string): unknown {
  return JSON.parse(
    raw
      .trim()
      .replace(/^```(?:json)?/i, "")
      .replace(/```$/, ""),
  );
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function records(v: unknown): Record<string, unknown>[] {
  return Array.isArray(v) ? v.filter(isRecord) : [];
}

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

const wordLookupCache = new Map<string, WordData>();

function wordCacheKey(word: string, sentence: string): string {
  return `${word.toLowerCase()}\0${sentence}`;
}

// ── Reading / Listening ──────────────────────────────────────────────────────

/** Dictionary entry for a word, in context. Only successful lookups are cached. */
export async function lookupWord(word: string, sentence: string): Promise<AiResult<WordData>> {
  const clean = word.replace(/[^A-Za-z'-]/g, "");
  const cacheKey = wordCacheKey(clean, sentence);
  const hit = wordLookupCache.get(cacheKey);
  if (hit) return { ok: true, data: hit };

  try {
    const raw = await aiComplete({
      task: "lookup",
      word: trimTo(clean, AI_LIMITS.word),
      sentence: trimTo(sentence, AI_LIMITS.sentence),
    });
    const j = parseModelJSON(raw);
    if (!isRecord(j) || !str(j.definition)) throw new Error("Malformed definition");
    const data: WordData = {
      pos: str(j.pos),
      phonetic: str(j.phonetic),
      definition: str(j.definition),
      example: str(j.example),
    };
    wordLookupCache.set(cacheKey, data);
    return { ok: true, data };
  } catch (e) {
    return {
      ok: false,
      error: aiFailureMessage(e, "Couldn't look up this word. Please try again."),
    };
  }
}

export type QuizResult =
  | { ok: true; questions: QuizQuestion[] }
  | { ok: false; error: string };

const UNREADABLE_MSG =
  "This doesn't look like a readable passage. Paste real text -- a few sentences or more — to study.";

/**
 * Multiple-choice comprehension questions about a passage, scoped to the level.
 * Returns `{ ok: false, error }` for unreadable/gibberish input or when the
 * generator can't be reached, so the screen can show the problem instead of a
 * misleading quiz.
 */
export async function makeQuiz(
  text: string,
  level: string,
): Promise<QuizResult> {
  let raw: string;
  try {
    raw = await aiComplete({
      task: "quiz",
      text: trimTo(text, AI_LIMITS.passage),
      level,
    });
  } catch (e) {
    return {
      ok: false,
      error: aiFailureMessage(e, "Couldn't reach the question generator. Please try again."),
    };
  }

  const quiz = parseQuiz(raw, level, AI_LIMITS.quizQuestions);
  if (quiz.kind === "unreadable") return { ok: false, error: UNREADABLE_MSG };
  if (quiz.kind === "malformed") {
    return { ok: false, error: "Couldn't make a quiz from this text. Please try again." };
  }
  return { ok: true, questions: quiz.questions };
}

/**
 * A short tutor reply grounded in the passage + conversation so far. Learner
 * messages in `history` that never got a reply (the question being asked now, or
 * one whose request failed) are left out, so `q` appears exactly once.
 */
export async function askTutor(
  text: string,
  history: TutorMessage[],
  q: string,
  level: string,
): Promise<AiResult<string>> {
  try {
    const reply = (
      await aiComplete({
        task: "tutor",
        text: trimTo(text, AI_LIMITS.passage),
        level,
        history: history
          .filter((m, i) => m.role === "tutor" || history[i + 1]?.role === "tutor")
          .slice(-AI_LIMITS.history)
          .map((m) => ({ role: m.role, text: trimTo(m.text, AI_LIMITS.message) })),
        question: trimTo(q, AI_LIMITS.question),
      })
    ).trim();
    if (!reply) throw new Error("Empty tutor reply");
    return { ok: true, data: reply };
  } catch (e) {
    return {
      ok: false,
      error: aiFailureMessage(e, "The tutor couldn't answer just now. Please try again."),
    };
  }
}

// ── Writing / Speaking ───────────────────────────────────────────────────────

/**
 * Validate the model's feedback. The score, message and grammar list are
 * required -- if any is malformed the whole reply is rejected (null), because a
 * score without its corrections would mislead. Optional sections are dropped
 * when malformed.
 */
function parseFeedback(raw: string): WritingFeedback | null {
  const j = parseModelJSON(raw);
  if (!isRecord(j)) return null;
  const { score, message, grammar } = j;
  if (typeof score !== "number" || !(score >= 0 && score <= 100)) return null;
  if (typeof message !== "string" || !Array.isArray(grammar)) return null;

  const corrections: Correction[] = [];
  for (const g of grammar) {
    if (!isRecord(g) || !str(g.mistake) || !str(g.correction)) return null;
    corrections.push({ mistake: str(g.mistake), correction: str(g.correction), why: str(g.why) });
  }

  const flow = isRecord(j.flow) ? j.flow : {};
  return {
    score: Math.round(score),
    message,
    grammar: corrections,
    vocabulary: records(j.vocabulary)
      .map((v) => ({
        word_or_phrase: str(v.word_or_phrase),
        feedback: str(v.feedback),
        try_instead: str(v.try_instead),
        why: str(v.why),
      }))
      .filter((v) => v.word_or_phrase && v.try_instead),
    flow: str(flow.big_picture)
      ? {
          big_picture: str(flow.big_picture),
          what_works: str(flow.what_works),
          where_you_lose_me: records(flow.where_you_lose_me)
            .map((f) => ({
              location: str(f.location),
              problem: str(f.problem),
              how_to_fix: str(f.how_to_fix),
            }))
            .filter((f) => f.problem),
          transitions: str(flow.transitions),
          paragraph_level: str(flow.paragraph_level),
          reader_experience: str(flow.reader_experience),
        }
      : null,
    what_you_nailed: Array.isArray(j.what_you_nailed)
      ? j.what_you_nailed.map(str).filter(Boolean)
      : [],
  };
}

/** Grade a learner's writing/transcript and return corrections. */
export async function checkWriting(
  topic: string,
  text: string,
  level: string,
): Promise<AiResult<WritingFeedback>> {
  try {
    const raw = await aiComplete({
      task: "writing",
      topic: trimTo(topic, AI_LIMITS.topic),
      text,
      level,
    });
    const feedback = parseFeedback(raw);
    if (!feedback) throw new Error("Malformed feedback");
    return { ok: true, data: feedback };
  } catch (e) {
    return {
      ok: false,
      error: aiFailureMessage(e, "Couldn't get feedback right now. Please try again."),
    };
  }
}
