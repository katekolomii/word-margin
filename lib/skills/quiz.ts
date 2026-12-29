import type { QuizQuestion } from "./ai";

/** Compare answers by their words: ignore case, spacing, quotes, list labels and end punctuation. */
function normalise(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[“”„"‘’'`]/g, "")
    .replace(/[‐-―]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\(?[a-d][).:]\s+/, "")
    .replace(/[\s.,;:!?…]+$/, "");
}

/** Which choice the answer names, or -1 when that isn't clear. */
export function answerIndex(choices: string[], answer: string): number {
  const exact = choices.indexOf(answer);
  if (exact >= 0) return exact;

  const wanted = normalise(answer);
  if (!wanted) return -1;
  const matches = choices.flatMap((c, i) => (normalise(c) === wanted ? [i] : []));
  if (matches.length === 1) return matches[0];
  if (matches.length > 1) return -1;

  // Some replies name the option by its letter instead of repeating it.
  const letter = /^\(?([A-D])[).:]?$/.exec(answer.trim());
  return letter ? "ABCD".indexOf(letter[1]) : -1;
}

export type ParsedQuiz =
  | { kind: "questions"; questions: QuizQuestion[] }
  | { kind: "unreadable" }
  | { kind: "malformed" };

/**
 * Read the model's quiz reply. A question is kept only when it has four
 * different choices and the answer clearly matches one of them, so a learner is
 * never told that a wrong answer is right.
 */
export function parseQuiz(raw: string, level: string, max: number): ParsedQuiz {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.trim().replace(/^```(?:json)?/i, "").replace(/```$/, ""));
  } catch {
    return { kind: "malformed" };
  }

  // The model flags incomprehensible input with {"error": "..."} instead of an array.
  if (!Array.isArray(parsed)) {
    return parsed && typeof parsed === "object" && "error" in parsed
      ? { kind: "unreadable" }
      : { kind: "malformed" };
  }

  const questions: QuizQuestion[] = [];
  for (const item of parsed as Record<string, unknown>[]) {
    if (!item || typeof item.question !== "string" || !item.question.trim()) continue;
    if (typeof item.answer !== "string" || !Array.isArray(item.choices)) continue;
    const choices: unknown[] = item.choices;
    if (choices.length !== 4) continue;
    if (!choices.every((c): c is string => typeof c === "string" && c.trim() !== "")) continue;
    if (new Set(choices.map((c) => c.trim())).size !== 4) continue;

    const correct = answerIndex(choices, item.answer);
    if (correct < 0) continue;
    questions.push({
      q: item.question,
      options: choices,
      correct,
      level,
      type: typeof item.question_type === "string" ? item.question_type : undefined,
      why: typeof item.explanation === "string" && item.explanation ? item.explanation : undefined,
    });
  }
  return questions.length
    ? { kind: "questions", questions: questions.slice(0, max) }
    : { kind: "malformed" };
}
