"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { WordMark } from "@/components/ui/WordMark";
import type { VocabWord } from "@/lib/vocab";

/**
 * A card that opens like a page. The cover asks and the page below answers.
 * What is hidden can't be read by a screen reader or reached with Tab.
 *
 * Give each card its own `key`: a new card then starts closed, and its answer is
 * never seen while the last one closes.
 */
export function Flashcard({
  word,
  reverse = false,
  onOpen,
}: {
  word: VocabWord;
  /** The cover shows the meaning and asks for the word. */
  reverse?: boolean;
  onOpen?: () => void;
}) {
  const [open, setOpen] = useState(false);
  // On from the first turn, so that a new card appears without moving.
  const [turned, setTurned] = useState(false);
  const cover = useRef<HTMLButtonElement>(null);
  const page = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (open ? page.current : cover.current)?.focus();
  }, [open]);

  function turn(next: boolean) {
    setTurned(true);
    setOpen(next);
    if (next) onOpen?.();
  }

  const pos = word.pos && <em className="font-reading text-sm lowercase">{word.pos}</em>;

  return (
    <div className="flashcard">
      <div ref={page} className="flashcard-page" tabIndex={-1} inert={!open}>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-text3">
          <span lang={word.language} className="min-w-0 break-words font-reading text-2xl text-text">
            <WordMark stage={word.status} labelled>
              {word.word}
            </WordMark>
          </span>
          {pos}
          <span className="text-xs">{word.status}</span>
        </div>
        {word.phonetic && <p className="mt-2 text-sm text-text3">{word.phonetic}</p>}
        <p className="mt-3 break-words font-reading text-lg text-text">{word.def}</p>
        {word.example && (
          <p lang={word.language} className="mt-2 break-words font-reading text-base text-text2">
            “{word.example}”
          </p>
        )}
        <button
          type="button"
          onClick={() => turn(false)}
          className="-mb-3 mt-3 inline-flex min-h-9 items-center self-start rounded-full text-sm font-bold text-rose hover:text-indigo"
        >
          Turn back
        </button>
      </div>

      <button
        ref={cover}
        type="button"
        className="flashcard-cover"
        data-open={open || undefined}
        data-turned={turned || undefined}
        inert={open}
        onClick={() => turn(true)}
      >
        {reverse ? (
          <Cover hint="Show the word">
            <span className="break-words font-reading text-2xl">{word.def}</span>
            {pos}
          </Cover>
        ) : (
          <Cover hint="Show the meaning">
            <span lang={word.language} className="break-words font-reading text-[32px] leading-10">
              {word.word}
            </span>
            {pos}
          </Cover>
        )}
      </button>
    </div>
  );
}

function Cover({ hint, children }: { hint: string; children: ReactNode }) {
  return (
    <>
      <span className="flex min-w-0 flex-col gap-2">{children}</span>
      <span className="mt-6 text-sm font-bold">{hint}</span>
    </>
  );
}
