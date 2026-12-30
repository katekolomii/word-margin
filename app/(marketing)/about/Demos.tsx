"use client";

import { useState } from "react";
import { WordMark } from "@/components/ui/WordMark";
import { APP_NAME } from "@/lib/brand";
import type { VocabStatus } from "@/lib/vocab";
import s from "./about.module.css";

const LABEL: Record<VocabStatus, string> = { new: "New", reviewing: "Reviewing", mastered: "Mastered" };
const NEXT: Record<VocabStatus, VocabStatus> = { new: "reviewing", reviewing: "mastered", mastered: "new" };
const nextLabel = (stage: VocabStatus) => (stage === "mastered" ? "Start again" : `Mark as ${NEXT[stage]}`);

const NOTES = {
  keep: `To have something and not lose it. In ${APP_NAME}, a word you save is a word you keep.`,
  margin: `The empty space beside a text. It is where readers write their notes, and where ${APP_NAME} explains things.`,
  unhurried: "Calm and slow, with no wish to rush. A few minutes a day is a good start.",
};
type NoteWord = keyof typeof NOTES;

/** The opening passage, with its notes in the margin. */
export function AnnotatedPage() {
  const [current, setCurrent] = useState<NoteWord>("margin");
  const [stages, setStages] = useState<Record<NoteWord, VocabStatus>>({
    keep: "mastered",
    margin: "reviewing",
    unhurried: "new",
  });
  const stage = stages[current];
  const word = (w: NoteWord) => (
    <button
      type="button"
      className={s.word}
      aria-pressed={w === current}
      aria-label={`${w}, ${LABEL[stages[w]]}`}
      onClick={() => setCurrent(w)}
    >
      <WordMark stage={stages[w]} labelled>
        {w}
      </WordMark>
    </button>
  );
  return (
    <div className={s.sheet}>
      <p className={s.text}>
        Most of us have looked up the same word five times. {APP_NAME} is built to help you {word("keep")} it.
        You read something you like, tap a word you don’t know, and its meaning appears in the{" "}
        {word("margin")}. Later the word comes back, at an {word("unhurried")} pace, until it is yours.
      </p>
      <aside className={s.aside} aria-label="Note">
        <div aria-live="polite">
          <strong>{current}</strong>
          <p>{NOTES[current]}</p>
          <p className={s.stage}>{LABEL[stage]}</p>
        </div>
        <button
          type="button"
          className={s.button}
          onClick={() => setStages((all) => ({ ...all, [current]: NEXT[stage] }))}
        >
          {nextLabel(stage)}
        </button>
      </aside>
    </div>
  );
}

export function KeepWord() {
  const [kept, setKept] = useState(false);
  const toggle = () => setKept(!kept);
  return (
    <div className={s.demo}>
      <p className={s.line}>
        The fog{" "}
        <button
          type="button"
          className={`${s.word} ${kept ? "" : s.lit}`}
          aria-label={kept ? "Take out the word lingered" : "Keep the word lingered"}
          onClick={toggle}
        >
          {kept ? (
            <WordMark stage="new" draw labelled>
              lingered
            </WordMark>
          ) : (
            "lingered"
          )}
        </button>{" "}
        over the harbor.
      </p>
      <div role="status">
        <p key={String(kept)} className={`${s.result} ${kept ? s.appear : ""}`}>
          {kept ? (
            <>
              <b>lingered</b>
              <br />
              Stayed longer than expected.
            </>
          ) : (
            "A new word in your story."
          )}
        </p>
      </div>
      <button type="button" className={s.button} onClick={toggle}>
        {kept ? "Take it out" : "Keep this word"}
      </button>
    </div>
  );
}

export function FixMistake() {
  const [fixed, setFixed] = useState(false);
  return (
    <div className={s.demo}>
      <p className={s.line} lang="es">
        {fixed ? (
          <span key="fixed" className={s.appear}>
            Ayer <del>voy</del>
            <ins>fui</ins> al cine.
          </span>
        ) : (
          "Ayer voy al cine."
        )}
      </p>
      <div role="status">
        <p key={String(fixed)} className={`${s.result} ${fixed ? s.appear : ""}`}>
          {fixed ? (
            <>
              <span lang="es">Ayer</span> means “yesterday”, so the verb goes in the past.
            </>
          ) : (
            "Someone learning Spanish wrote this."
          )}
        </p>
      </div>
      <button type="button" className={s.button} onClick={() => setFixed(!fixed)}>
        {fixed ? "Start again" : "Check it"}
      </button>
    </div>
  );
}

export function PickMaterial() {
  const [kind, setKind] = useState<"text" | "audio">("text");
  return (
    <div className={s.demo}>
      {kind === "text" ? (
        <div key="text">
          <p className={s.line} lang="uk">
            Вечір був тихий, і місто засинало.
          </p>
          <p className={s.result}>Paste a story or an article.</p>
        </div>
      ) : (
        <div key="audio" className={s.appear}>
          <p className={`${s.line} ${s.audio}`}>
            <svg viewBox="0 0 34 34" aria-hidden="true">
              <circle cx="17" cy="17" r="17" fill="var(--rose)" />
              <path d="M13.5 10.5v13l10.5-6.5z" fill="#fff" />
            </svg>
            A podcast you like
          </p>
          <p className={s.result}>Paste a link, then listen and read along.</p>
        </div>
      )}
      <fieldset className={s.pick} aria-label="What to practice with">
        {(["text", "audio"] as const).map((k) => (
          <label key={k}>
            <input type="radio" name="pick" checked={kind === k} onChange={() => setKind(k)} />
            {k === "text" ? "Text" : "Audio"}
          </label>
        ))}
      </fieldset>
    </div>
  );
}

export function PenLine() {
  const [stage, setStage] = useState<VocabStatus>("new");
  return (
    <div>
      <h3>Mark it as you learn</h3>
      <p>The line under a word fills in.</p>
      <div className={s.pen}>
        <WordMark stage={stage} labelled>
          unhurried
        </WordMark>
      </div>
      <p className={s.stage} role="status">
        {LABEL[stage]}
      </p>
      <button type="button" className={`${s.button} ${s.plain}`} onClick={() => setStage(NEXT[stage])}>
        {nextLabel(stage)}
      </button>
    </div>
  );
}

const DECK = [
  {
    word: "quay",
    lang: "en",
    language: "English",
    sound: "/kiː/",
    meaning: "The stone edge of a harbor, where boats stop.",
    example: "We lingered on the quay.",
  },
  {
    word: "madrugada",
    lang: "es",
    language: "Spanish",
    sound: "/maðɾuˈɣaða/",
    meaning: "The hours between midnight and sunrise.",
    example: "Llegamos de madrugada.",
  },
  {
    word: "затишок",
    lang: "uk",
    language: "Ukrainian",
    sound: "/ˈzɑtɪʃok/",
    meaning: "A warm, quiet, sheltered feeling, like home.",
    example: "У домі був затишок.",
  },
  {
    word: "Fernweh",
    lang: "de",
    language: "German",
    sound: "/ˈfɛʁnveː/",
    meaning: "A longing to be somewhere far away.",
    example: "Ich habe Fernweh.",
  },
];

export function PageCard() {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const { word, lang, language, sound, meaning, example } = DECK[index];
  return (
    <div>
      <h3>Turn the page to check</h3>
      <p>The meaning is underneath.</p>
      <button
        // A new card starts closed, without turning back over the next meaning.
        key={word}
        type="button"
        className={s.card}
        aria-expanded={open}
        aria-label={
          open ? `${word}: ${meaning} ${example}` : `${word}, ${language}. Turn the page to see the meaning`
        }
        onClick={() => setOpen(!open)}
      >
        <span aria-hidden="true">
          <b>{meaning}</b>
          <span lang={lang}>{example}</span>
        </span>
        <span className={s.leaf} aria-hidden="true">
          <b lang={lang}>{word}</b>
          <span>
            {language} {sound}
          </span>
        </span>
      </button>
      <div className={s.row}>
        <button type="button" className={s.button} onClick={() => setOpen(!open)}>
          {open ? "Close the page" : "Turn the page"}
        </button>
        <button
          type="button"
          className={`${s.button} ${s.plain}`}
          onClick={() => {
            setOpen(false);
            setIndex((index + 1) % DECK.length);
          }}
        >
          Next word
        </button>
      </div>
    </div>
  );
}
