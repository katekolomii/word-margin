import type { VocabWord } from "@/lib/vocab";
import { defaultSrs, isDue, type CardSrs } from "./srs";

export type StudyMode = "classic" | "reverse" | "anki";

export type QueueItem = {
  word: VocabWord;
  srs: CardSrs;
};

export const STUDY_MODES: {
  id: StudyMode;
  title: string;
  description: string;
}[] = [
  {
    id: "classic",
    title: "Classic",
    description: "See the word, flip for the definition. Mark known or still learning.",
  },
  {
    id: "reverse",
    title: "Reverse",
    description: "See the definition, recall the word. Builds active recall.",
  },
  {
    id: "anki",
    title: "Anki",
    description: "Spaced repetition with Again / Hard / Good / Easy — cards reschedule automatically.",
  },
];

/** Linear deck for classic & reverse modes. */
export function buildPracticeDeck(words: VocabWord[]): VocabWord[] {
  return words.filter((w) => w.status === "new" || w.status === "reviewing");
}

const MAX_NEW_PER_ANKI_SESSION = 20;

/** Due queue for Anki mode: due reviews first, then new cards (capped). */
export function buildAnkiDeck(words: VocabWord[], now = Date.now()): QueueItem[] {
  const due: QueueItem[] = [];
  const fresh: QueueItem[] = [];

  for (const word of words) {
    const srs = word.srs ?? defaultSrs(now);
    if (!isDue(srs, now)) continue;

    const item = { word, srs };
    if (word.status === "new" || srs.repetitions === 0) {
      fresh.push(item);
    } else {
      due.push(item);
    }
  }

  return [...due, ...fresh.slice(0, MAX_NEW_PER_ANKI_SESSION)];
}

export function countDueAnki(words: VocabWord[], now = Date.now()): number {
  return buildAnkiDeck(words, now).length;
}
