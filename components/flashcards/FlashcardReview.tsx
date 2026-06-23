"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { VocabWord } from "@/lib/vocab";
import { setWordStatus } from "@/app/(app)/_actions/vocab";
import { updateWordSrs } from "@/app/(app)/_actions/vocab";
import { FlashcardIcon } from "@/app/(app)/_components/icons";
import {
  STUDY_MODES,
  buildAnkiDeck,
  buildPracticeDeck,
  countDueAnki,
  type StudyMode,
} from "@/lib/flashcards/deck";
import {
  nextSrs,
  ratingLabel,
  type SrsRating,
} from "@/lib/flashcards/srs";
import { VocabFlipCard } from "./VocabFlipCard";

function EmptyState() {
  return (
    <div className="anim-fade-up rounded-[16px] border-[.5px] border-border bg-bg2 px-8 py-14 text-center shadow-card">
      <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-[14px] bg-violet-dim text-violet [&_svg]:size-7">
        <FlashcardIcon />
      </div>
      <div className="mb-2 font-serif text-[22px] text-text">Nothing to review yet</div>
      <p className="mb-6 text-[13px] leading-relaxed text-text2">
        Save words while reading or listening, or add them on your vocabulary page.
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

function SessionComplete({
  summary,
  onAgain,
}: {
  summary: string;
  onAgain: () => void;
}) {
  return (
    <div className="anim-fade-up rounded-[16px] border-[.5px] border-border bg-bg2 px-8 py-14 text-center shadow-card">
      <div className="mb-2 font-serif text-[28px] text-text">Session complete</div>
      <p className="mb-6 text-[13px] text-text2">{summary}</p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onAgain}
          className="rounded-[10px] border-[.5px] border-border bg-bg px-5 py-2.5 text-[13px] text-text2 transition-colors hover:bg-bg3"
        >
          Study again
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

function ModePicker({
  mode,
  setMode,
  practiceCount,
  ankiDue,
  onStart,
}: {
  mode: StudyMode;
  setMode: (m: StudyMode) => void;
  practiceCount: number;
  ankiDue: number;
  onStart: () => void;
}) {
  const canStart =
    mode === "anki" ? ankiDue > 0 : practiceCount > 0;

  return (
    <div className="anim-fade-up">
      <div className="mb-6">
        <div className="mb-1 text-[11px] uppercase tracking-[.12em] text-text3">Flashcard review</div>
        <div className="font-serif text-[26px] text-text">Choose a study mode</div>
      </div>

      <div className="mb-6 flex flex-col gap-3">
        {STUDY_MODES.map((m) => {
          const selected = mode === m.id;
          const count = m.id === "anki" ? ankiDue : practiceCount;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={[
                "rounded-[14px] border-[.5px] p-4 text-left transition-colors duration-150",
                selected
                  ? "border-[rgba(123,110,200,.45)] bg-violet-dim"
                  : "border-border2 bg-bg2 hover:border-border hover:bg-bg3",
              ].join(" ")}
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="text-[15px] text-text">{m.title}</span>
                <span className="text-[11px] text-text3">
                  {count} {count === 1 ? "card" : "cards"}
                </span>
              </div>
              <p className="text-[12px] leading-relaxed text-text2">{m.description}</p>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onStart}
        disabled={!canStart}
        className="flex w-full items-center justify-center gap-2 rounded-[10px] border-[.5px] border-[rgba(123,110,200,.45)] bg-violet-dim px-6 py-[11px] text-[13px] text-violet transition-colors hover:bg-[rgba(123,110,200,.28)] disabled:opacity-40 [&_svg]:size-4"
      >
        <FlashcardIcon />
        Start session
      </button>
    </div>
  );
}

function PracticeSession({
  deck,
  mode,
  source,
  onExit,
}: {
  deck: VocabWord[];
  mode: "classic" | "reverse";
  source: "firestore" | "fallback";
  onExit: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(false);
  const [known, setKnown] = useState(0);
  const [learning, setLearning] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const card = deck[index];
  const progress = deck.length ? ((index + (done ? 1 : 0)) / deck.length) * 100 : 100;
  const reverse = mode === "reverse";

  function advance() {
    setFlipped(false);
    if (index + 1 >= deck.length) setDone(true);
    else setIndex((i) => i + 1);
  }

  function persist(status: "mastered" | "reviewing", onDone: () => void) {
    if (!card) return;
    if (source === "firestore") {
      startTransition(async () => {
        const res = await setWordStatus(card.id, status);
        if (!res.ok) setNotice(res.error ?? "Could not update word.");
        onDone();
      });
    } else {
      onDone();
    }
  }

  if (done) {
    return (
      <SessionComplete
        summary={`You reviewed ${deck.length} ${deck.length === 1 ? "card" : "cards"} — ${known} known, ${learning} still learning.`}
        onAgain={() => {
          setIndex(0);
          setDone(false);
          setKnown(0);
          setLearning(0);
          setFlipped(false);
        }}
      />
    );
  }

  const frontWord = (
    <>
      <div className="font-serif text-[32px] text-text">{card.word}</div>
      <div className="mt-1 text-[11px] uppercase tracking-[.06em] text-text3">{card.pos}</div>
    </>
  );
  const backDef = (
    <>
      <div className="text-[15px] leading-relaxed text-text">{card.def}</div>
      <div className="mt-3 text-[10px] uppercase tracking-[.06em] text-text3">{card.level}</div>
    </>
  );

  return (
    <div>
      <SessionHeader
        title={reverse ? "Reverse recall" : "Classic"}
        current={index + 1}
        total={deck.length}
        progress={progress}
        onBack={onExit}
      />
      {notice && <Notice message={notice} />}
      {source === "fallback" && <DemoBanner />}

      <VocabFlipCard
        flipped={flipped}
        onFlip={() => setFlipped((f) => !f)}
        front={
          reverse
            ? {
                label: "Definition",
                labelClass: "text-cobalt",
                children: backDef,
                hint: "Tap to reveal the word →",
              }
            : {
                label: "Word",
                labelClass: "text-violet",
                children: frontWord,
                hint: "Tap to reveal definition →",
              }
        }
        back={
          reverse
            ? {
                label: "Word",
                labelClass: "text-violet",
                children: frontWord,
                hint: "← Tap to flip back",
              }
            : {
                label: "Definition",
                labelClass: "text-cobalt",
                children: backDef,
                hint: "← Tap to flip back",
              }
        }
      />

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            setLearning((l) => l + 1);
            persist("reviewing", advance);
          }}
          disabled={pending}
          className="rounded-[12px] border-[.5px] border-border bg-cobalt-dim px-4 py-3 text-[13px] text-cobalt disabled:opacity-50"
        >
          Still learning
        </button>
        <button
          type="button"
          onClick={() => {
            setKnown((k) => k + 1);
            persist("mastered", advance);
          }}
          disabled={pending}
          className="rounded-[12px] border-[.5px] border-[rgba(123,110,200,.45)] bg-violet-dim px-4 py-3 text-[13px] text-violet disabled:opacity-50"
        >
          Got it
        </button>
      </div>
    </div>
  );
}

function AnkiSession({
  initialQueue,
  source,
  onExit,
}: {
  initialQueue: ReturnType<typeof buildAnkiDeck>;
  source: "firestore" | "fallback";
  onExit: () => void;
}) {
  const [queue, setQueue] = useState(initialQueue);
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(false);
  const [stats, setStats] = useState({ again: 0, hard: 0, good: 0, easy: 0 });
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const current = queue[0];
  const total = initialQueue.length;
  const reviewed = total - queue.length + (done ? 1 : 0);
  const progress = total ? (reviewed / total) * 100 : 100;

  function finishRating(rating: SrsRating) {
    if (!current) return;
    const next = nextSrs(current.srs, rating);
    setStats((s) => ({ ...s, [rating]: s[rating] + 1 }));

    const advanceQueue = () => {
      setRevealed(false);
      if (rating === "again") {
        setQueue((prev) => {
          if (prev.length <= 1) return [{ word: current.word, srs: next }];
          return [...prev.slice(1), { word: current.word, srs: next }];
        });
      } else {
        setQueue((prev) => {
          const rest = prev.slice(1);
          if (rest.length === 0) {
            setDone(true);
            return [];
          }
          return rest;
        });
      }
    };

    if (source === "firestore") {
      startTransition(async () => {
        const res = await updateWordSrs(current.word.id, next);
        if (!res.ok) setNotice(res.error ?? "Could not save progress.");
        advanceQueue();
      });
    } else {
      advanceQueue();
    }
  }

  if (done || !current) {
    const { again, hard, good, easy } = stats;
    return (
      <SessionComplete
        summary={`Anki session — ${again + hard + good + easy} ratings: ${again} again, ${hard} hard, ${good} good, ${easy} easy.`}
        onAgain={() => {
          setQueue(initialQueue);
          setDone(false);
          setRevealed(false);
          setStats({ again: 0, hard: 0, good: 0, easy: 0 });
        }}
      />
    );
  }

  const card = current.word;
  const srs = current.srs;

  return (
    <div>
      <SessionHeader
        title="Anki"
        current={reviewed + 1}
        total={total}
        progress={progress}
        onBack={onExit}
      />
      {notice && <Notice message={notice} />}
      {source === "fallback" && <DemoBanner />}

      <div className="mb-5 rounded-[16px] border-[.5px] border-border bg-bg2 p-6 shadow-card">
        <span className="text-[10px] font-bold uppercase tracking-[.08em] text-violet">Word</span>
        <div className="my-8">
          <div className="font-serif text-[32px] text-text">{card.word}</div>
          <div className="mt-1 text-[11px] uppercase tracking-[.06em] text-text3">{card.pos}</div>
        </div>

        {!revealed ? (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="w-full rounded-[10px] border-[.5px] border-border bg-bg px-4 py-3 text-[13px] text-text2 transition-colors hover:bg-bg3"
          >
            Show answer
          </button>
        ) : (
          <div className="border-t-[.5px] border-border2 pt-5">
            <span className="text-[10px] font-bold uppercase tracking-[.08em] text-cobalt">Answer</span>
            <div className="mt-3 text-[15px] leading-relaxed text-text">{card.def}</div>
          </div>
        )}
      </div>

      {revealed && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(
            [
              { rating: "again" as const, label: "Again", className: "bg-rose-dim text-rose border-rose-line" },
              { rating: "hard" as const, label: "Hard", className: "bg-bg3 text-text2 border-border" },
              { rating: "good" as const, label: "Good", className: "bg-cobalt-dim text-cobalt border-border" },
              { rating: "easy" as const, label: "Easy", className: "bg-violet-dim text-violet border-[rgba(123,110,200,.45)]" },
            ] as const
          ).map(({ rating, label, className }) => (
            <button
              key={rating}
              type="button"
              disabled={pending}
              onClick={() => finishRating(rating)}
              className={`rounded-[10px] border-[.5px] px-2 py-3 text-center transition-colors hover:brightness-95 disabled:opacity-50 ${className}`}
            >
              <div className="text-[12px] font-medium">{label}</div>
              <div className="mt-0.5 text-[10px] opacity-80">{ratingLabel(rating, srs)}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SessionHeader({
  title,
  current,
  total,
  progress,
  onBack,
}: {
  title: string;
  current: number;
  total: number;
  progress: number;
  onBack: () => void;
}) {
  return (
    <>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <div className="mb-1 text-[11px] uppercase tracking-[.12em] text-text3">{title}</div>
          <div className="font-serif text-[26px] text-text">
            Card {current} <span className="text-text3">of {total}</span>
          </div>
        </div>
        <button type="button" onClick={onBack} className="text-[12px] text-violet hover:underline">
          ← Modes
        </button>
      </div>
      <div className="mb-4 h-[6px] overflow-hidden rounded-[3px] bg-bg4">
        <div
          className="h-full rounded-[3px] bg-gradient-to-r from-violet to-rose transition-[width] duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
    </>
  );
}

function Notice({ message }: { message: string }) {
  return (
    <div className="mb-4 rounded-[10px] border-[.5px] border-rose-line bg-rose-dim px-3 py-2 text-[11px] text-rose">
      {message}
    </div>
  );
}

function DemoBanner() {
  return (
    <div className="mb-4 text-[10px] text-text3">
      Demo deck — connect Firebase and sign in to save your progress.
    </div>
  );
}

export default function FlashcardReview({
  words,
  source,
}: {
  words: VocabWord[];
  source: "firestore" | "fallback";
}) {
  const [mode, setMode] = useState<StudyMode>("classic");
  const [started, setStarted] = useState(false);

  const practiceDeck = buildPracticeDeck(words);
  const ankiDeck = buildAnkiDeck(words);
  const ankiDue = countDueAnki(words);

  if (practiceDeck.length === 0 && ankiDue === 0) {
    return <EmptyState />;
  }

  if (!started) {
    return (
      <ModePicker
        mode={mode}
        setMode={setMode}
        practiceCount={practiceDeck.length}
        ankiDue={ankiDue}
        onStart={() => setStarted(true)}
      />
    );
  }

  if (mode === "anki") {
    if (ankiDeck.length === 0) {
      return (
        <div className="anim-fade-up rounded-[16px] border-[.5px] border-border bg-bg2 px-8 py-10 text-center">
          <p className="mb-4 text-[13px] text-text2">No cards are due right now. Check back later!</p>
          <button
            type="button"
            onClick={() => setStarted(false)}
            className="text-[13px] text-violet hover:underline"
          >
            ← Choose another mode
          </button>
        </div>
      );
    }
    return (
      <AnkiSession
        initialQueue={ankiDeck}
        source={source}
        onExit={() => setStarted(false)}
      />
    );
  }

  return (
    <PracticeSession
      deck={practiceDeck}
      mode={mode}
      source={source}
      onExit={() => setStarted(false)}
    />
  );
}
