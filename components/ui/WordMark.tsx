import type { ReactNode } from "react";
import type { VocabStatus } from "@/lib/vocab";

/**
 * The LangSpace signature: a pen line under a saved word that is inked in as the
 * word is learned. The stage is a shape (dots, half inked, fully inked), not a
 * color. Styles live in globals.css (`.word-mark`).
 *
 * Screen readers hear the stage after the word. Pass `labelled` when the stage
 * is already written next to the word, so it isn't read twice.
 */
export function WordMark({
  stage,
  labelled = false,
  children,
}: {
  stage: VocabStatus;
  labelled?: boolean;
  children: ReactNode;
}) {
  return (
    <span className="word-mark" data-stage={stage}>
      {children}
      <svg viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true">
        <path className="word-mark-dots" d="M1 3.5H99" />
        <path className="word-mark-ink" d="M1 3.8C22 2.6 41 3.2 58 3.6S86 3.1 99 2.5" />
      </svg>
      {!labelled && <span className="sr-only">, saved word, {stage}</span>}
    </span>
  );
}
