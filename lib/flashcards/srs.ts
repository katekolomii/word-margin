/** Anki-style ease ratings for spaced repetition. */
export type SrsRating = "again" | "hard" | "good" | "easy";

export type CardSrs = {
  /** Days until the next review (0 = learning step). */
  interval: number;
  ease: number;
  repetitions: number;
  dueAt: string;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const LEARNING_AGAIN_MS = 10 * 60 * 1000;

export function defaultSrs(now = Date.now()): CardSrs {
  return {
    interval: 0,
    ease: 2.5,
    repetitions: 0,
    dueAt: new Date(now).toISOString(),
  };
}

export function isDue(srs: CardSrs, now = Date.now()): boolean {
  return new Date(srs.dueAt).getTime() <= now;
}

/** Simplified SM-2 scheduling inspired by Anki. */
export function nextSrs(current: CardSrs, rating: SrsRating, now = Date.now()): CardSrs {
  let { interval, ease, repetitions } = current;

  if (rating === "again") {
    return {
      interval: 0,
      ease: Math.max(1.3, ease - 0.2),
      repetitions: 0,
      dueAt: new Date(now + LEARNING_AGAIN_MS).toISOString(),
    };
  }

  if (rating === "hard") {
    ease = Math.max(1.3, ease - 0.15);
    if (repetitions === 0) interval = 1;
    else interval = Math.max(1, Math.round(interval * 1.2));
    repetitions += 1;
  } else if (rating === "good") {
    if (repetitions === 0) interval = 1;
    else if (repetitions === 1) interval = 3;
    else interval = Math.max(1, Math.round(interval * ease));
    repetitions += 1;
  } else {
    ease = Math.min(3, ease + 0.15);
    if (repetitions === 0) interval = 4;
    else interval = Math.max(1, Math.round(interval * ease * 1.3));
    repetitions += 1;
  }

  return {
    interval,
    ease,
    repetitions,
    dueAt: new Date(now + interval * DAY_MS).toISOString(),
  };
}

/** Human-readable hint for what each rating will do. */
export function ratingLabel(rating: SrsRating, srs: CardSrs): string {
  const preview = nextSrs(srs, rating);
  if (rating === "again") return "<10 min";
  if (preview.interval === 0) return "<1 day";
  if (preview.interval === 1) return "1 day";
  return `${preview.interval} days`;
}

export function srsToStatus(interval: number, repetitions: number): "new" | "reviewing" | "mastered" {
  if (interval >= 21 && repetitions >= 3) return "mastered";
  if (repetitions === 0) return "new";
  return "reviewing";
}
