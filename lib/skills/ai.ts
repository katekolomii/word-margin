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

type AiTask = "lookup" | "tutor" | "quiz" | "writing";

type AiRequest = {
  prompt: string;
  task: AiTask;
  cacheKey?: string;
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

/** POST a prompt to the server AI route. Throws when AI is unavailable. */
async function aiComplete({ prompt, task, cacheKey }: AiRequest): Promise<string> {
  const res = await fetch("/api/ai/complete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, task, cacheKey }),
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
      prompt:
        `Dictionary entry for the word "${clean}" as used in: "${sentence}". Reply ONLY minified JSON: ` +
        `{"pos":"part of speech, one word uppercase","phonetic":"IPA in slashes","definition":"one clear gloss","example":"a short example sentence using the word"}.`,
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

type RawQuizItem = {
  question: string;
  choices: string[];
  answer: string;
  question_type: string;
  explanation: string;
};

/** The reading-comprehension question-generation prompt (multiple choice). */
// A full video/article transcript can be tens of thousands of tokens, which
// burns the AI token budget fast (and can exceed per-request limits). A quiz
// only needs enough material to draw comprehension questions from, so cap the
// passage at a generous-but-bounded length, trimmed to a word boundary.
const MAX_QUIZ_CHARS = 12_000;

function capPassage(text: string): string {
  if (text.length <= MAX_QUIZ_CHARS) return text;
  const slice = text.slice(0, MAX_QUIZ_CHARS);
  const lastSpace = slice.lastIndexOf(" ");
  return (lastSpace > 0 ? slice.slice(0, lastSpace) : slice) + " …";
}

function quizPrompt(n: number, level: string, text: string): string {
  return `You are a language-learning reading comprehension teacher.

Your task is to generate comprehension questions based ONLY on information explicitly stated in the provided text. The goal is to help language learners understand the content of the text, not analyze literature.

Generate ${n} multiple-choice questions appropriate for CEFR level ${level}.

FIRST, decide whether the text is a coherent, readable passage. If it is NOT -- for example random or nonsensical words, gibberish, keyboard mashing, a list of unrelated tokens, repeated characters, or something too short or fragmentary to comprehend -- do NOT invent questions. Return ONLY this exact JSON object and nothing else: {"error":"unreadable"}

Rules

- Every question must be answerable using information found in the text.
- Focus on comprehension of meaning, not literary analysis.
- Test understanding of: facts, people, places, actions, events, descriptions, causes, consequences, intentions that are explicitly stated, sequence of events, main ideas.
- Do NOT ask about: metaphors, symbolism, themes, author's purpose, writing style, literary devices, grammar terminology, vocabulary definitions unless specifically requested.
- Do NOT ask questions whose answers require outside knowledge.
- Avoid repeating the same information across multiple questions.
- Prioritize the most important information in the text.
- Questions should sound natural and conversational, as if asked by a language tutor.
- Paraphrase every question -- do NOT copy phrases, clauses, or distinctive wording verbatim from the text. Rephrase the idea in your own words so the learner has to understand the meaning rather than pattern-match identical strings. (This applies to the question text only; the answer field must still faithfully reflect what the text states, as required below.)
- The LANGUAGE of each question must match the target CEFR level -- not just its content. A C1 question can ask about a simple fact, but it should still be phrased with C1-level sentence complexity and vocabulary; an A1 question must never contain subordinate clauses, idioms, or low-frequency words, even if testing a complex cause-effect relationship.
- The answer field must be a direct paraphrase or quote of what the text states -- never inferred, elaborated, or supplemented with outside information. If the text states something approximately, the answer should preserve that same level of certainty (don't convert "seemed tired" into "was tired").
- Each question must have exactly 4 choices: one correct answer and three distractors.
- Distractors must be plausible but clearly wrong once the text is understood correctly -- never trivially absurd, never technically also true, and never something the text doesn't mention at all (invented distractors that require outside knowledge to rule out are not allowed).
- Good distractor sources, in order of preference: (a) a different but real detail from the text that doesn't answer this specific question, (b) a common misreading of the text (e.g. swapping who did what, reversing a cause and effect, picking the wrong time/place mentioned nearby), (c) the opposite of the correct answer. Use at most one opposite-style distractor per question set.
- Shuffle the position of the correct answer across questions -- do not always place it first or in the same slot.

question_type values: one of fact, person, place, action, event, description, cause_effect, sequence, main_idea, inference. (inference is only valid for B1+.)

Level guidance
- A1-A2: Ask direct questions. Simple wording: short sentences, high-frequency vocabulary, no subordinate clauses. Focus mostly on facts and basic actions. Avoid inference questions.
- B1-B2: Include some cause-and-effect questions. Include simple inference questions only when the answer is strongly supported by the text. Ask about relationships between events. Sentence structure can include one subordinate clause; vocabulary should stay mid-frequency.
- C1-C2: Ask questions that require connecting information from multiple parts of the text. Ask about arguments, reasoning, and conclusions. Do not ask subjective interpretation questions. Sentence structure and vocabulary should reflect native-level phrasing.

Focus on information that is important for understanding the text. Avoid questions about minor details unless the text is very short. Prefer questions that help the learner understand: what happened, why it happened, who was involved, what changed, what the outcome was. A learner who answers all questions correctly should understand the text's core message.

Explanation rules (the "explanation" field)
- Write 2–3 sentences that teach the learner something, not just confirm the answer.
- Always quote or closely paraphrase the specific part of the text that supports the answer -- use the phrasing "The text says…" or "According to the passage…" to anchor the reasoning.
- Then explain WHY that part of the text makes this answer correct and the distractors wrong. For cause-effect or inference questions, show the reasoning chain step by step.
- Never open with "The correct answer is…" or restate the answer choice verbatim as the first sentence.
- Keep language at ${level} level so the learner can follow the explanation.

Before returning the JSON, silently verify: every answer is directly supported by the text; no two questions test the same piece of information; question language complexity matches ${level}; no question_type is inference if ${level} is A1 or A2; no metaphor/symbolism/theme/author's-purpose/vocabulary-definition questions; question count equals exactly ${n}; every question has exactly 4 choices and the answer exactly matches one of them; no distractor is technically also correct or requires outside knowledge to eliminate; the correct answer's position is varied across questions; every explanation cites the text and explains the reasoning. If any check fails, revise before returning output.

Return ONLY a valid JSON array, with no preamble, no explanation, and no markdown code fences. Each element must have exactly these five fields:
[{"question":"string","choices":["string","string","string","string"],"answer":"string -- must exactly match one of the four strings in choices","question_type":"one of the values listed above","explanation":"2–3 sentences: cite the text, then explain the reasoning"}]

TEXT:
${capPassage(text)}`;
}

export type QuizResult =
  | { ok: true; questions: QuizQuestion[] }
  | { ok: false; error: string };

const UNREADABLE_MSG =
  "This doesn't look like a readable passage. Paste real text -- a few sentences or more — to study.";

async function quizCacheKey(text: string, level: string, n: number): Promise<string> {
  const payload = `${level}\0${n}\0${text}`;
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
  const hex = Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
  return `quiz:${hex}`;
}

/**
 * Multiple-choice comprehension questions about a passage, scoped to the level.
 * Returns `{ ok: false, error }` for unreadable/gibberish input or when the
 * generator can't be reached, so the screen can show the problem instead of a
 * misleading quiz.
 */
export async function makeQuiz(
  text: string,
  level: string,
  n = 5,
): Promise<QuizResult> {
  let raw: string;
  try {
    raw = await aiComplete({
      task: "quiz",
      prompt: quizPrompt(n, level, text),
      cacheKey: await quizCacheKey(text, level, n),
    });
  } catch (e) {
    if (e instanceof AiRequestError && (e.status === 429 || e.notConfigured)) {
      return { ok: false, error: aiFailureMessage(e, "") };
    }
    const msg = e instanceof Error ? e.message : "";
    if (/rate limit|quota|tokens per day|TPD|429/i.test(msg)) {
      return {
        ok: false,
        error: "The AI service hit its usage limit for now. Please try again later.",
      };
    }
    return { ok: false, error: "Couldn't reach the question generator. Please try again." };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(
      raw.trim().replace(/^```json?/i, "").replace(/```$/, "").trim(),
    );
  } catch {
    return { ok: false, error: "Couldn't turn this text into questions. Try a clearer passage." };
  }

  // The model flags incomprehensible input with {"error": "..."} instead of an array.
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && "error" in parsed) {
    return { ok: false, error: UNREADABLE_MSG };
  }

  const items = (Array.isArray(parsed) ? parsed : []) as RawQuizItem[];
  const questions = items
    .filter(
      (r) =>
        r &&
        typeof r.question === "string" &&
        Array.isArray(r.choices) &&
        r.choices.length === 4,
    )
    .map((r): QuizQuestion => {
      const idx = r.choices.indexOf(r.answer);
      return {
        q: r.question,
        options: r.choices,
        correct: idx >= 0 ? idx : 0,
        level,
        type: r.question_type,
        why: r.explanation || undefined,
      };
    })
    .slice(0, n);

  if (!questions.length) {
    return { ok: false, error: UNREADABLE_MSG };
  }
  return { ok: true, questions };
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
    const convo = history
      .filter((m, i) => m.role === "tutor" || history[i + 1]?.role === "tutor")
      .map((m) => `${m.role === "user" ? "Learner" : "Tutor"}: ${m.text}`)
      .join("\n");
    const reply = (
      await aiComplete({
        task: "tutor",
        prompt:
          `You are a warm, precise language tutor helping a ${level} English learner understand a passage. ` +
          `Answer in 2-4 sentences, concrete and encouraging, in language a ${level} learner can follow.\n\n` +
          `PASSAGE:\n${capPassage(text)}\n\n${convo}\nLearner: ${q}\nTutor:`,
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
      prompt:
        `You are a warm, honest writing tutor grading a ${level} English learner's response to: "${topic}".\n\n` +
        `Assess everything and give real feedback like you're talking to the student:\n` +
        `1. GRAMMAR ACCURACY (EVERY mistake at this level, no exceptions)\n` +
        `2. VOCABULARY (word choice, whether it fits your message)\n` +
        `3. FLOW AND COHERENCE (how your ideas connect, build, and land)\n\n` +
        `CRITICAL: Do not skip grammar mistakes. If the score reflects errors, point out every single one.\n\n` +
        `Reply ONLY as minified JSON with no extra text:\n` +
        `{"score":0-100,"message":"one warm, genuine sentence to the student","grammar":[{"mistake":"exact phrase from their text","correction":"what it should be","why":"short reason"}],"vocabulary":[{"word_or_phrase":"what you used","feedback":"why this doesn't quite work (too informal / vague / wrong tone / imprecise)","try_instead":"better option","why":"short reason"}],"flow":{"big_picture":"Does your argument or story actually make sense from start to finish? Are your main ideas clear?","what_works":"What connections between ideas are strong here","where_you_lose_me":[{"location":"which part / which paragraph","problem":"what happens here that breaks the flow (abrupt jump / idea not developed / unclear connection / repetition / missing link)","how_to_fix":"specific way to strengthen this (add transition / develop the idea more / connect back to previous point / explain the link between sentences)"}],"transitions":"Do you move smoothly between ideas, or do they feel choppy? Any advice?","paragraph_level":"How well do your paragraphs stick to one main idea? Do they build on each other?","reader_experience":"Where did I get confused or have to reread? What would make this clearer to follow?"},"what_you_nailed":["what you did really well"]}\n\n` +
        `TEXT:\n${text}`,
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
