/** Size limits for AI inputs. The browser trims to these; the server enforces them. */
export const AI_LIMITS = {
  // A full transcript can be tens of thousands of tokens, which burns the AI
  // budget fast. This is plenty for a quiz or a tutor chat.
  passage: 12_000,
  writing: 12_000,
  topic: 500,
  word: 60,
  sentence: 1_000,
  question: 1_000,
  message: 4_000,
  history: 20,
  /** Questions per quiz. */
  quizQuestions: 5,
} as const;

/** Trim text to `max` characters, at a word boundary where possible. */
export function trimTo(text: string, max: number): string {
  if (text.length <= max) return text;
  const slice = text.slice(0, max - 2);
  const lastSpace = slice.lastIndexOf(" ");
  return (lastSpace > 0 ? slice.slice(0, lastSpace) : slice) + " …";
}
