import "server-only";
import { createHash } from "node:crypto";
import type { AiTask } from "./config";
import { AI_LIMITS } from "./limits";
import { LEVELS, type Level } from "@/lib/data/topics";

/**
 * Builds AI prompts and cache keys on the server. The browser only sends the
 * inputs below, so nobody can run their own prompts through our AI account or
 * store a false quiz in the cache that other learners are served.
 */

export type TutorTurn = { role: "tutor" | "user"; text: string };

/** What the browser may send to /api/ai/complete. */
export type AiInput =
  | { task: "lookup"; word: string; sentence: string }
  | { task: "quiz"; text: string; level: string }
  | { task: "tutor"; text: string; level: string; history: TutorTurn[]; question: string }
  | { task: "writing"; topic: string; text: string; level: string };

export type AiJob = {
  task: AiTask;
  prompt: string;
  /** Set for quizzes only: their answers are shared between learners. */
  quiz?: { cacheKey: string; level: Level };
};

export type AiJobResult =
  | { ok: true; job: AiJob }
  | { ok: false; status: 400 | 413; error: string };

class InvalidInput extends Error {
  readonly status: 400 | 413;
  constructor(status: 400 | 413, message: string) {
    super(message);
    this.status = status;
  }
}

function field(body: Record<string, unknown>, name: string, max: number): string {
  const value = body[name];
  if (typeof value !== "string" || !value.trim()) {
    throw new InvalidInput(400, `Missing or invalid "${name}".`);
  }
  if (value.length > max) {
    throw new InvalidInput(413, `That text is too long. Keep it under ${max} characters.`);
  }
  return value;
}

function levelField(body: Record<string, unknown>): Level {
  const level = LEVELS.find((l) => l === body.level);
  if (!level) throw new InvalidInput(400, 'Missing or invalid "level".');
  return level;
}

function historyField(body: Record<string, unknown>): TutorTurn[] {
  const { history } = body;
  if (!Array.isArray(history) || history.length > AI_LIMITS.history) {
    throw new InvalidInput(400, 'Missing or invalid "history".');
  }
  return history.map((turn) => {
    if (!turn || (turn.role !== "tutor" && turn.role !== "user")) {
      throw new InvalidInput(400, 'Missing or invalid "history".');
    }
    return { role: turn.role, text: field(turn, "text", AI_LIMITS.message) };
  });
}

/** Check the request body and turn it into a prompt. */
export function buildAiJob(body: unknown): AiJobResult {
  try {
    if (!body || typeof body !== "object") throw new InvalidInput(400, "Invalid request.");
    return { ok: true, job: jobFor(body as Record<string, unknown>) };
  } catch (e) {
    if (e instanceof InvalidInput) return { ok: false, status: e.status, error: e.message };
    throw e;
  }
}

function jobFor(body: Record<string, unknown>): AiJob {
  switch (body.task) {
    case "lookup": {
      const word = field(body, "word", AI_LIMITS.word);
      if (!/^[A-Za-z'-]+$/.test(word)) throw new InvalidInput(400, 'Missing or invalid "word".');
      return {
        task: "lookup",
        prompt: lookupPrompt(word, field(body, "sentence", AI_LIMITS.sentence)),
      };
    }
    case "quiz": {
      const level = levelField(body);
      const prompt = quizPrompt(AI_LIMITS.quizQuestions, level, field(body, "text", AI_LIMITS.passage));
      // Hashing the whole prompt means editing the prompt also retires old answers.
      const cacheKey = `quiz-v2:${createHash("sha256").update(prompt).digest("hex")}`;
      return { task: "quiz", prompt, quiz: { cacheKey, level } };
    }
    case "tutor":
      return {
        task: "tutor",
        prompt: tutorPrompt(
          field(body, "text", AI_LIMITS.passage),
          levelField(body),
          historyField(body),
          field(body, "question", AI_LIMITS.question),
        ),
      };
    case "writing":
      return {
        task: "writing",
        prompt: writingPrompt(
          field(body, "topic", AI_LIMITS.topic),
          field(body, "text", AI_LIMITS.writing),
          levelField(body),
        ),
      };
    default:
      throw new InvalidInput(400, 'Missing or invalid "task".');
  }
}

function lookupPrompt(word: string, sentence: string): string {
  return (
    `Dictionary entry for the word "${word}" as used in: "${sentence}". Reply ONLY minified JSON: ` +
    `{"pos":"part of speech, one word uppercase","phonetic":"IPA in slashes","definition":"one clear gloss","example":"a short example sentence using the word"}.`
  );
}

function tutorPrompt(text: string, level: Level, history: TutorTurn[], question: string): string {
  const convo = history
    .map((m) => `${m.role === "user" ? "Learner" : "Tutor"}: ${m.text}`)
    .join("\n");
  return (
    `You are a warm, precise language tutor helping a ${level} English learner understand a passage. ` +
    `Answer in 2-4 sentences, concrete and encouraging, in language a ${level} learner can follow.\n\n` +
    `PASSAGE:\n${text}\n\n${convo}\nLearner: ${question}\nTutor:`
  );
}

function writingPrompt(topic: string, text: string, level: Level): string {
  return (
    `You are a warm, honest writing tutor grading a ${level} English learner's response to: "${topic}".\n\n` +
    `Assess everything and give real feedback like you're talking to the student:\n` +
    `1. GRAMMAR ACCURACY (EVERY mistake at this level, no exceptions)\n` +
    `2. VOCABULARY (word choice, whether it fits your message)\n` +
    `3. FLOW AND COHERENCE (how your ideas connect, build, and land)\n\n` +
    `CRITICAL: Do not skip grammar mistakes. If the score reflects errors, point out every single one.\n\n` +
    `Reply ONLY as minified JSON with no extra text:\n` +
    `{"score":0-100,"message":"one warm, genuine sentence to the student","grammar":[{"mistake":"exact phrase from their text","correction":"what it should be","why":"short reason"}],"vocabulary":[{"word_or_phrase":"what you used","feedback":"why this doesn't quite work (too informal / vague / wrong tone / imprecise)","try_instead":"better option","why":"short reason"}],"flow":{"big_picture":"Does your argument or story actually make sense from start to finish? Are your main ideas clear?","what_works":"What connections between ideas are strong here","where_you_lose_me":[{"location":"which part / which paragraph","problem":"what happens here that breaks the flow (abrupt jump / idea not developed / unclear connection / repetition / missing link)","how_to_fix":"specific way to strengthen this (add transition / develop the idea more / connect back to previous point / explain the link between sentences)"}],"transitions":"Do you move smoothly between ideas, or do they feel choppy? Any advice?","paragraph_level":"How well do your paragraphs stick to one main idea? Do they build on each other?","reader_experience":"Where did I get confused or have to reread? What would make this clearer to follow?"},"what_you_nailed":["what you did really well"]}\n\n` +
    `TEXT:\n${text}`
  );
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
${text}`;
}
