"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { setWordStatus, updateWordSrs, type ActionResult } from "@/app/(app)/_actions/vocab";
import { Button, ButtonLink } from "@/components/skills/Button";
import { BlankNotebook } from "@/components/ui/BlankNotebook";
import { Notice } from "@/components/ui/Notice";
import { SectionTitle } from "@/components/ui/PageHeader";
import { ProgressBar } from "@/components/ui/ProgressBar";
import {
  STUDY_MODES,
  buildAnkiDeck,
  buildPracticeDeck,
  type QueueItem,
  type StudyMode,
} from "@/lib/flashcards/deck";
import { nextSrs, ratingLabel, type SrsRating } from "@/lib/flashcards/srs";
import type { VocabResult, VocabWord } from "@/lib/vocab";
import { Flashcard } from "./Flashcard";

const cards = (n: number) => `${n} ${n === 1 ? "card" : "cards"}`;

/**
 * The deck is fixed when a session starts. Every answer refreshes `words` from
 * the server, and a deck that shrank with them would skip cards.
 */
type Session =
  | { id: number; mode: "classic" | "reverse"; deck: VocabWord[] }
  | { id: number; mode: "anki"; deck: QueueItem[] };

export default function FlashcardReview({ words, source }: Pick<VocabResult, "words" | "source">) {
  const practice = buildPracticeDeck(words);
  const due = buildAnkiDeck(words);
  const [mode, setMode] = useState<StudyMode>(practice.length > 0 ? "classic" : "anki");
  const [session, setSession] = useState<Session | null>(null);

  const count = (m: StudyMode) => (m === "anki" ? due.length : practice.length);

  function start() {
    const id = (session?.id ?? 0) + 1;
    setSession(mode === "anki" ? { id, mode, deck: due } : { id, mode, deck: practice });
  }

  if (session) {
    const shared = {
      onExit: () => setSession(null),
      onAgain: count(session.mode) > 0 ? start : undefined,
    };
    return session.mode === "anki" ? (
      <AnkiSession key={session.id} deck={session.deck} {...shared} />
    ) : (
      <PracticeSession key={session.id} deck={session.deck} mode={session.mode} {...shared} />
    );
  }

  if (source === "fallback") return <Notice tone="error">Your words could not be loaded.</Notice>;
  if (practice.length === 0 && due.length === 0) return <NothingToReview hasWords={words.length > 0} />;

  return (
    <section aria-labelledby="modes">
      <SectionTitle id="modes">How would you like to practice?</SectionTitle>
      <div role="group" aria-labelledby="modes" className="mt-4 flex flex-col gap-3">
        {STUDY_MODES.map((m) => {
          const active = m.id === mode;
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={active}
              onClick={() => setMode(m.id)}
              className={[
                "rounded-md border p-4 text-left transition-colors duration-150 sm:px-5",
                active ? "border-rose bg-rose-dim" : "border-field bg-bg2 hover:bg-bg3",
              ].join(" ")}
            >
              <span className="flex items-baseline justify-between gap-4">
                <span className={`text-base font-bold ${active ? "text-rose" : "text-text"}`}>{m.title}</span>
                <span className="shrink-0 text-sm text-text2">
                  {m.id === "anki" ? `${cards(count(m.id))} due` : cards(count(m.id))}
                </span>
              </span>
              <span className="mt-1 block text-sm text-text2">{m.description}</span>
            </button>
          );
        })}
      </div>
      <Button className="mt-6" onClick={start} disabled={count(mode) === 0}>
        Start review
      </Button>
    </section>
  );
}

function NothingToReview({ hasWords }: { hasWords: boolean }) {
  return (
    <div className="flex flex-col items-start gap-x-10 gap-y-2 sm:flex-row sm:items-center">
      <div className="w-full max-w-[260px] shrink-0">
        <BlankNotebook />
      </div>
      <div>
        <p className="font-serif text-2xl font-semibold leading-8 text-balance text-text">
          {hasWords ? "No words to review right now" : "Save words while you read, then review them here"}
        </p>
        <ButtonLink href="/reading" className="mt-5">
          Choose something to read
        </ButtonLink>
      </div>
    </div>
  );
}

/** Saves an answer, then moves on. If saving fails, the card stays so the learner can try again. */
function useAnswer() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  function answer(save: () => Promise<ActionResult>, next: () => void) {
    startTransition(async () => {
      const res = await save().catch((): ActionResult => ({ ok: false }));
      if (res.ok) {
        setError(null);
        next();
      } else {
        setError(`${res.error ?? "Could not save your answer."} Please try again.`);
      }
    });
  }
  return { answer, error, pending };
}

type SessionProps = { onExit: () => void; onAgain?: () => void };

function PracticeSession({
  deck,
  mode,
  onExit,
  onAgain,
}: SessionProps & { deck: VocabWord[]; mode: "classic" | "reverse" }) {
  const [index, setIndex] = useState(0);
  const [known, setKnown] = useState(0);
  const { answer, error, pending } = useAnswer();
  const card = deck[index];

  if (!card) {
    return (
      <SessionComplete onExit={onExit} onAgain={onAgain}>
        You reviewed {cards(deck.length)}: {known} known, {deck.length - known} still learning.
      </SessionComplete>
    );
  }

  const rate = (status: "mastered" | "reviewing") =>
    answer(
      () => setWordStatus(card.id, status),
      () => {
        if (status === "mastered") setKnown((n) => n + 1);
        setIndex((i) => i + 1);
      },
    );

  return (
    <SessionFrame mode={mode} done={index} total={deck.length} error={error} onExit={onExit}>
      <Flashcard key={index} word={card} reverse={mode === "reverse"} />
      <div className="mt-5 grid grid-cols-2 gap-3">
        <Button variant="outline" disabled={pending} onClick={() => rate("reviewing")}>
          Still learning
        </Button>
        <Button disabled={pending} onClick={() => rate("mastered")}>
          Got it
        </Button>
      </div>
    </SessionFrame>
  );
}

const RATINGS: { rating: SrsRating; label: string }[] = [
  { rating: "again", label: "Again" },
  { rating: "hard", label: "Hard" },
  { rating: "good", label: "Good" },
  { rating: "easy", label: "Easy" },
];

function AnkiSession({ deck, onExit, onAgain }: SessionProps & { deck: QueueItem[] }) {
  const [queue, setQueue] = useState(deck);
  const [turn, setTurn] = useState(0);
  const [openedTurn, setOpenedTurn] = useState(-1);
  const [stats, setStats] = useState({ again: 0, hard: 0, good: 0, easy: 0 });
  const { answer, error, pending } = useAnswer();
  const current = queue[0];

  if (!current) {
    return (
      <SessionComplete onExit={onExit} onAgain={onAgain}>
        You reviewed {cards(deck.length)}. Your ratings: {stats.again} again, {stats.hard} hard, {stats.good} good,{" "}
        {stats.easy} easy.
      </SessionComplete>
    );
  }

  function rate(rating: SrsRating) {
    const srs = nextSrs(current.srs, rating);
    answer(
      () => updateWordSrs(current.word.id, srs),
      () => {
        setStats((s) => ({ ...s, [rating]: s[rating] + 1 }));
        // "Again" puts the card at the end of this session.
        setQueue(([first, ...rest]) => (rating === "again" ? [...rest, { word: first.word, srs }] : rest));
        setTurn((n) => n + 1);
      },
    );
  }

  return (
    <SessionFrame mode="anki" done={deck.length - queue.length} total={deck.length} error={error} onExit={onExit}>
      <Flashcard key={turn} word={current.word} onOpen={() => setOpenedTurn(turn)} />
      {openedTurn === turn && (
        <div role="group" aria-label="How well did you remember it?" className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {RATINGS.map(({ rating, label }) => (
            <Button
              key={rating}
              variant="outline"
              className="flex-col !gap-0"
              disabled={pending}
              onClick={() => rate(rating)}
            >
              {label}
              <span className="text-xs font-normal text-text2">{ratingLabel(rating, current.srs)}</span>
            </Button>
          ))}
        </div>
      )}
    </SessionFrame>
  );
}

/** Where the learner is in the session, above the card. */
function SessionFrame({
  mode,
  done,
  total,
  error,
  onExit,
  children,
}: {
  mode: StudyMode;
  done: number;
  total: number;
  error: string | null;
  onExit: () => void;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby="session">
      <div className="mb-3 flex items-center justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <SectionTitle id="session">{STUDY_MODES.find((m) => m.id === mode)?.title}</SectionTitle>
          <p className="text-sm tabular-nums text-text2">
            Card {done + 1} of {total}
          </p>
        </div>
        <Button variant="ghost" size="sm" className="-mr-3" onClick={onExit}>
          Change mode
        </Button>
      </div>
      <div className="mb-6">
        <ProgressBar label="Cards reviewed" value={done} max={total} />
      </div>
      {error && (
        <div className="mb-4">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
      {children}
    </section>
  );
}

function SessionComplete({ onExit, onAgain, children }: SessionProps & { children: ReactNode }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);
  return (
    <section>
      <h2 ref={title} tabIndex={-1} data-step-title className="font-serif text-2xl font-semibold leading-8 text-text">
        Session complete
      </h2>
      <p className="mt-2 text-base text-text2">{children}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        {onAgain && <Button onClick={onAgain}>Study again</Button>}
        <Button variant="outline" onClick={onExit}>
          Change mode
        </Button>
        <ButtonLink variant="outline" href="/words">
          Go to Words
        </ButtonLink>
      </div>
    </section>
  );
}
