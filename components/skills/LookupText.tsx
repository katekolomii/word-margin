"use client";

import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { MarginNote } from "@/components/ui/MarginLayout";
import { WordMark } from "@/components/ui/WordMark";
import type { VocabStatus } from "@/lib/vocab";

/** Where a word stands: paragraph, then its place among that paragraph's parts. */
export type WordAt = { paragraph: number; part: number };

// Words land on the odd places, whatever stands between them on the even ones.
const WORDS = /(\p{Script=Latin}+(?:['’-]\p{Script=Latin}+)*)/u;

/**
 * A passage whose words can be looked up. The note opens after the line the word
 * is on: in the margin when there is one, under the line when there isn't.
 *
 * The passage is one Tab stop. Arrow keys move between words, Enter looks one
 * up, and Escape closes the note.
 */
export function LookupText({
  text,
  label = "Passage",
  row,
  selected,
  note,
  noteLabel,
  stageOf,
  isNew,
  onWord,
  onClose,
}: {
  /** One text with blank lines between paragraphs, or the lines of a transcript. */
  text: string | string[];
  label?: string;
  /** Puts something around a paragraph, such as the time of a transcript line. */
  row?: (index: number, paragraph: ReactNode) => ReactNode;
  selected: WordAt | null;
  note: ReactNode;
  noteLabel: string;
  /** The stage of a saved word, or null. */
  stageOf: (word: string) => VocabStatus | null;
  /** True for a word saved on this screen, whose line is drawn in. */
  isNew: (word: string) => boolean;
  onWord: (word: string, at: WordAt) => void;
  onClose: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const paragraphs = useMemo(
    () => (typeof text === "string" ? text.split(/\n\s*\n/) : text).map((p) => p.split(WORDS)),
    [text],
  );
  const [tabStop, setTabStop] = useState<string | null>(null);
  const firstWord = paragraphs.findIndex((parts) => parts.length > 1);
  const stop = tabStop ?? `${firstWord}-1`;

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape" && selected) {
      onClose();
      root.current
        ?.querySelector<HTMLElement>(`[data-word="${selected.paragraph}-${selected.part}"]`)
        ?.focus();
      return;
    }
    const current = e.target as HTMLElement;
    if (!current.dataset.word) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      current.click();
      return;
    }
    const words = Array.from(root.current?.querySelectorAll<HTMLElement>("[data-word]") ?? []);
    const i = words.indexOf(current);
    const next =
      e.key === "ArrowRight"
        ? words[i + 1]
        : e.key === "ArrowLeft"
          ? words[i - 1]
          : e.key === "Home"
            ? words[0]
            : e.key === "End"
              ? words.at(-1)
              : undefined;
    if (!next) return;
    e.preventDefault();
    next.focus();
  }

  return (
    <div
      ref={root}
      role="group"
      aria-label={label}
      aria-describedby="lookup-help"
      onKeyDown={onKeyDown}
      className="font-reading text-[17px] leading-8 text-text sm:text-lg sm:leading-8"
    >
      <p id="lookup-help" className="sr-only">
        Use the left and right arrow keys to move between words. Press Enter to see a meaning.
      </p>
      {paragraphs.map((parts, p) => {
        const paragraph = (
          <Paragraph
            parts={parts}
            selectedPart={selected?.paragraph === p ? selected.part : null}
            note={<MarginNote label={noteLabel}>{note}</MarginNote>}
            renderWord={(word, i) => {
              const key = `${p}-${i}`;
              const stage = stageOf(word);
              const open = selected?.paragraph === p && selected.part === i;
              return (
                <span
                  data-word={key}
                  tabIndex={key === stop ? 0 : -1}
                  aria-current={open || undefined}
                  className="text-word"
                  onFocus={() => setTabStop(key)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onWord(word, { paragraph: p, part: i });
                  }}
                >
                  {stage ? (
                    <WordMark stage={stage} draw={isNew(word)}>
                      {word}
                    </WordMark>
                  ) : (
                    word
                  )}
                </span>
              );
            }}
          />
        );
        return <Fragment key={p}>{row ? row(p, paragraph) : paragraph}</Fragment>;
      })}
    </div>
  );
}

/** One paragraph, opened up after the selected word's line to let the note in. */
function Paragraph({
  parts,
  selectedPart,
  note,
  renderWord,
}: {
  parts: string[];
  selectedPart: number | null;
  note: ReactNode;
  renderWord: (word: string, index: number) => ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [lineEnd, setLineEnd] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || selectedPart === null) return;
    const findLineEnd = () => {
      // Measured as if the note weren't there, since it splits the text.
      const open = el.querySelector<HTMLElement>(":scope > .margin-note");
      if (open) open.style.display = "none";
      const spans = Array.from(el.querySelectorAll<HTMLElement>(":scope > [data-part]"));
      const line = spans[selectedPart]?.getBoundingClientRect();
      let end = spans.length - 1;
      if (line) {
        for (let i = selectedPart + 1; i < spans.length; i++) {
          const rect = Array.from(spans[i].getClientRects()).at(-1);
          if (rect && rect.top >= line.bottom - 2) {
            end = i - 1;
            break;
          }
        }
      }
      if (open) open.style.display = "";
      flushSync(() => setLineEnd(end));
    };
    // Runs now and whenever the lines may break differently, always before paint.
    const observer = new ResizeObserver(findLineEnd);
    observer.observe(el);
    return () => observer.disconnect();
  }, [selectedPart]);

  const at = selectedPart !== null && lineEnd !== null && lineEnd >= selectedPart ? lineEnd : null;
  const children = parts.map((text, i) => (
    <span key={i} data-part>
      {i % 2 ? renderWord(text, i) : text}
    </span>
  ));
  // One keyed list, so the words stay mounted when the note moves between them.
  if (at !== null) children.splice(at + 1, 0, <Fragment key="note">{note}</Fragment>);

  return (
    <div ref={box} className="mt-4 break-words first-of-type:mt-0">
      {children}
    </div>
  );
}
