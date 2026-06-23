"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { VocabWord } from "@/lib/vocab";
import { setWordStatus } from "@/app/(app)/_actions/vocab";
import { FlashcardIcon } from "@/app/(app)/_components/icons";

function reviewDeck(words: VocabWord[]): VocabWord[] {
  return words.filter((w) => w.status === "new" || w.status === "reviewing");
}

export default function FlashcardReview({
  words,
  source,
}: {
  words: VocabWord[];
  source: "firestore" | "fallback";
}) {
  const deck = reviewDeck(words);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(false);
  const [known, setKnown] = useState(0);
  const [learning, setLearning] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const card = deck[index];
  const progress = deck.length ? ((index + (done ? 1 : 0)) / deck.length) * 100 : 100;

  function advance() {
    setFlipped(false);
    if (index + 1 >= deck.length) {
      setDone(true);
    } else {
      setIndex((i) => i + 1);
    }
  }

  function handleKnown() {
    if (!card) return;
    setKnown((k) => k + 1);
    if (source === "firestore") {
      startTransition(async () => {
        const res = await setWordStatus(card.id, "mastered");
        if (!res.ok) setNotice(res.error ?? "Could not update word.");
        advance();
      });
    } else {
      advance();
    }
  }

  function handleLearning() {
    if (!card) return;
    setLearning((l) => l + 1);
    if (source === "firestore") {
      startTransition(async () => {
        const res = await setWordStatus(card.id, "reviewing");
        if (!res.ok) setNotice(res.error ?? "Could not update word.");
        advance();
      });
    } else {
      advance();
    }
  }

  if (deck.length === 0) {
    return (
      <div className="anim-fade-up rounded-[16px] border-[.5px] border-border bg-bg2 px-8 py-14 text-center shadow-card">
        <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-[14px] bg-violet-dim text-violet [&_svg]:size-7">
          <FlashcardIcon />
        </div>
        <div className="mb-2 font-serif text-[22px] text-text">Nothing to review yet</div>
        <p className="mb-6 text-[13px] leading-relaxed text-text2">
          Save words while reading or listening, or add them on your vocabulary page. Words marked{" "}
          <span className="text-rose">new</span> or <span className="text-cobalt">reviewing</span> show up
          here.
        </p>
        <Link
          href="/words"
          className="inline-flex rounded-[10px] border-[.5px] border-[rgba(123,110,200,.45)] bg-violet-dim px-5 py-2.5 text-[13px] text-violet transition-colors hover:bg-[rgba(123,110,200,.2)]"
        >
          Go to vocabulary →
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="anim-fade-up rounded-[16px] border-[.5px] border-border bg-bg2 px-8 py-14 text-center shadow-card">
        <div className="mb-2 font-serif text-[28px] text-text">Session complete</div>
        <p className="mb-6 text-[13px] text-text2">
          You reviewed {deck.length} {deck.length === 1 ? "word" : "words"} — {known} marked as known,{" "}
          {learning} still learning.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setIndex(0);
              setDone(false);
              setKnown(0);
              setLearning(0);
              setFlipped(false);
            }}
            className="rounded-[10px] border-[.5px] border-border bg-bg px-5 py-2.5 text-[13px] text-text2 transition-colors hover:bg-bg3"
          >
            Review again
          </button>
          <Link
            href="/words"
            className="rounded-[10px] border-[.5px] border-[rgba(123,110,200,.45)] bg-violet-dim px-5 py-2.5 text-[13px] text-violet transition-colors hover:bg-[rgba(123,110,200,.2)]"
          >
            Back to vocabulary
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="anim-fade-up">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <div className="mb-1 text-[11px] uppercase tracking-[.12em] text-text3">Flashcard review</div>
          <div className="font-serif text-[26px] text-text">
            Card {index + 1} <span className="text-text3">of {deck.length}</span>
          </div>
        </div>
        <Link href="/words" className="text-[12px] text-violet hover:underline">
          All words →
        </Link>
      </div>

      <div className="mb-4 h-[6px] overflow-hidden rounded-[3px] bg-bg4">
        <div
          className="h-full rounded-[3px] bg-gradient-to-r from-violet to-rose transition-[width] duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      {notice && (
        <div className="mb-4 rounded-[10px] border-[.5px] border-rose-line bg-rose-dim px-3 py-2 text-[11px] text-rose">
          {notice}
        </div>
      )}

      {source === "fallback" && (
        <div className="mb-4 text-[10px] text-text3">
          Demo deck — connect Firebase and sign in to save your progress.
        </div>
      )}

      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        className="mb-5 block w-full text-left"
        style={{ perspective: 1000 }}
        aria-label={flipped ? "Hide definition" : "Show definition"}
      >
        <div
          className="relative min-h-[220px] w-full transition-transform duration-500"
          style={{
            transformStyle: "preserve-3d",
            transform: flipped ? "rotateY(180deg)" : "none",
          }}
        >
          <div
            className="absolute inset-0 flex flex-col justify-between rounded-[16px] border-[.5px] border-border bg-bg2 p-6 shadow-card"
            style={{ backfaceVisibility: "hidden" }}
          >
            <span className="text-[10px] font-bold uppercase tracking-[.08em] text-violet">Word</span>
            <div>
              <div className="font-serif text-[32px] text-text">{card.word}</div>
              <div className="mt-1 text-[11px] uppercase tracking-[.06em] text-text3">{card.pos}</div>
            </div>
            <span className="text-[11px] text-text3">Tap to reveal definition →</span>
          </div>
          <div
            className="absolute inset-0 flex flex-col justify-between rounded-[16px] border-[.5px] border-[rgba(123,110,200,.35)] bg-bg2 p-6 shadow-card"
            style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
          >
            <span className="text-[10px] font-bold uppercase tracking-[.08em] text-cobalt">Definition</span>
            <div>
              <div className="text-[15px] leading-relaxed text-text">{card.def}</div>
              <div className="mt-3 text-[10px] uppercase tracking-[.06em] text-text3">{card.level}</div>
            </div>
            <span className="text-[11px] text-text3">← Tap to flip back</span>
          </div>
        </div>
      </button>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handleLearning}
          disabled={pending}
          className="rounded-[12px] border-[.5px] border-border bg-cobalt-dim px-4 py-3 text-[13px] text-cobalt transition-colors hover:brightness-95 disabled:opacity-50"
        >
          Still learning
        </button>
        <button
          type="button"
          onClick={handleKnown}
          disabled={pending}
          className="rounded-[12px] border-[.5px] border-[rgba(123,110,200,.45)] bg-violet-dim px-4 py-3 text-[13px] text-violet transition-colors hover:bg-[rgba(123,110,200,.2)] disabled:opacity-50"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
