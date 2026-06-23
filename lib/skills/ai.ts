// Client-side AI helpers for the skill screens. Each calls the server route
// /api/ai/complete and degrades to a deterministic fallback when AI isn't
// configured (no ANTHROPIC_API_KEY) or the call fails — so every screen works
// out of the box and lights up real Claude the moment a key is added.

export type WordData = {
  pos: string;
  phonetic: string;
  definition: string;
  example: string;
};

export type WordSelection = {
  word: string;
  loading: boolean;
  data: WordData | null;
};

export type QuizQuestion = {
  q: string;
  options: string[];
  correct: number;
  level: string;
  why: string;
};

export type TutorMessage = { role: "tutor" | "user"; text: string };

export type Correction = { mistake: string; correction: string; why: string };

export type WritingFeedback = {
  score: number;
  summary: string;
  corrections: Correction[];
};

/** POST a prompt to the server AI route. Throws when AI is unavailable. */
async function claudeComplete(prompt: string): Promise<string> {
  const res = await fetch("/api/ai/complete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });
  if (!res.ok) throw new Error("AI unavailable");
  const data = await res.json();
  if (typeof data.text !== "string") throw new Error("Bad AI response");
  return data.text;
}

async function aiJSON<T>(prompt: string, fallback: T): Promise<T> {
  try {
    const raw = await claudeComplete(prompt);
    return JSON.parse(
      raw
        .trim()
        .replace(/^```json?/i, "")
        .replace(/```$/, ""),
    ) as T;
  } catch {
    return fallback;
  }
}

// ── Reading / Listening ──────────────────────────────────────────────────────

export const FALLBACK_QUIZ: QuizQuestion[] = [
  { q: "What mood does the opening create?", options: ["Tense and fearful", "Calm and reverent", "Chaotic and loud", "Cold and hostile"], correct: 1, level: "B2", why: "The “wistful silence” and gentle imagery establish a calm, reverent tone." },
  { q: "What literary device is “each ring of growth a quiet record”?", options: ["Personification", "Metaphor", "Simile", "Alliteration"], correct: 1, level: "B2", why: "Attributing a documentary function to a physical object is metaphor." },
  { q: "What does the narrator feel in the forest?", options: ["Bored", "Both fleeting and rooted", "Afraid", "Triumphant"], correct: 1, level: "B2", why: "The text says one feels “simultaneously ephemeral and rooted.”" },
  { q: "Why pair “ephemeral” and “rooted”?", options: ["For rhyme", "To create deliberate tension", "By accident", "To list features"], correct: 1, level: "C1", why: "The contrast between fleeting and permanent creates a deliberate tension." },
  { q: "Which word best describes the trees’ role?", options: ["Indifferent", "Witnesses", "Intruders", "Decorations"], correct: 1, level: "B2", why: "The trees “had witnessed the passage of seasons” — patient witnesses." },
];

/** Dictionary entry for a word, in context. */
export async function lookupWord(word: string, sentence: string): Promise<WordData> {
  const clean = word.replace(/[^A-Za-z'-]/g, "");
  const fb: WordData = {
    pos: "",
    phonetic: "",
    definition: "Definition unavailable offline.",
    example: sentence,
  };
  return aiJSON<WordData>(
    `Dictionary entry for the word "${clean}" as used in: "${sentence}". Reply ONLY minified JSON: ` +
      `{"pos":"part of speech, one word uppercase","phonetic":"IPA in slashes","definition":"one clear gloss","example":"a short example sentence using the word"}.`,
    fb,
  );
}

/** Five rising-difficulty comprehension questions about a passage. */
export async function makeQuiz(text: string, level: string): Promise<QuizQuestion[]> {
  const j = await aiJSON<{ questions: QuizQuestion[] }>(
    `Write exactly 5 reading-comprehension questions (rising difficulty) about this passage for a ${level} learner. ` +
      `Each: 4 options, one correct, a CEFR level tag, and a one-sentence rationale. Reply ONLY minified JSON: ` +
      `{"questions":[{"q":"","options":["","","",""],"correct":0,"level":"${level}","why":""}]}\n\nPASSAGE:\n${text}`,
    { questions: FALLBACK_QUIZ },
  );
  return (j.questions && j.questions.length ? j.questions : FALLBACK_QUIZ).slice(0, 5);
}

/** A short tutor reply grounded in the passage + conversation so far. */
export async function askTutor(
  text: string,
  history: TutorMessage[],
  q: string,
): Promise<string> {
  try {
    const convo = history
      .map((m) => `${m.role === "user" ? "Learner" : "Tutor"}: ${m.text}`)
      .join("\n");
    return (
      await claudeComplete(
        `You are a warm, precise language tutor helping a B2 English learner understand a passage. ` +
          `Answer in 2-4 sentences, concrete and encouraging.\n\nPASSAGE:\n${text}\n\n${convo}\nLearner: ${q}\nTutor:`,
      )
    ).trim();
  } catch {
    return "I can give a fuller answer when connected, but in short: look at how the word's connotations interact with the surrounding imagery — that contrast usually carries the author's intent.";
  }
}

// ── Writing / Speaking ───────────────────────────────────────────────────────

export const FALLBACK_FEEDBACK: WritingFeedback = {
  score: 78,
  summary: "Clear ideas and good range — a few tense and article slips to tidy up.",
  corrections: [
    { mistake: "I am living here since five years", correction: "I have lived here for five years", why: "Duration up to now uses the present perfect, and “for” marks a length of time." },
    { mistake: "It depends of the weather", correction: "It depends on the weather", why: "The verb “depend” takes the preposition “on”, not “of”." },
    { mistake: "informations about the city", correction: "information about the city", why: "“Information” is uncountable, so it has no plural “-s”." },
  ],
};

/** Grade a learner's writing/transcript and return corrections. */
export async function checkWriting(
  topic: string,
  text: string,
  level: string,
): Promise<WritingFeedback> {
  try {
    const raw = await claudeComplete(
      `You are an encouraging writing tutor grading a ${level} English learner's response to: "${topic}". ` +
        `Assess grammar accuracy. Reply ONLY minified JSON: {"score":0-100,"summary":"one warm sentence","corrections":[{"mistake":"the exact wrong phrase from their text","correction":"the corrected phrase","why":"one short reason"}]} with up to 4 corrections (fewer if the writing is clean).\n\nTEXT:\n${text}`,
    );
    const j = JSON.parse(
      raw
        .trim()
        .replace(/^```json?/i, "")
        .replace(/```$/, ""),
    ) as WritingFeedback;
    if (typeof j.score === "number" && Array.isArray(j.corrections)) return j;
    throw new Error("bad shape");
  } catch {
    return FALLBACK_FEEDBACK;
  }
}
