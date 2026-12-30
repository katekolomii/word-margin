import type { VocabStatus } from "@/lib/vocab";

/** Different days with a right answer that make a word mastered. */
export const DAYS_TO_MASTER = 3;

export type WordProgress = {
  status: VocabStatus;
  /** Right answers counted so far, at most one a day. */
  gotItCount: number;
  /** The day of the last counted answer, "YYYY-MM-DD", or null when the count is 0. */
  gotItDay: string | null;
};

/**
 * Where a word stands after an answer in Review.
 *  • Right: a new word moves to reviewing. The third right answer, each on a
 *    different day, makes it mastered. A mastered word stays as it is.
 *  • Wrong: the count starts again from 0, and the word goes to reviewing.
 */
export function afterAnswer(word: WordProgress, gotIt: boolean, today: string): WordProgress {
  if (!gotIt) return { status: "reviewing", gotItCount: 0, gotItDay: null };
  if (word.status === "mastered") return word;
  if (word.gotItDay === today) return { ...word, status: "reviewing" };

  const gotItCount = word.gotItCount + 1;
  return {
    status: gotItCount >= DAYS_TO_MASTER ? "mastered" : "reviewing",
    gotItCount,
    gotItDay: today,
  };
}
