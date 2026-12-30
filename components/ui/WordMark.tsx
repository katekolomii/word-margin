"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { VocabStatus } from "@/lib/vocab";

/**
 * The signature: a pen line under a saved word. Dotted is new, half filled is
 * reviewing, solid is mastered, so the stage is a shape and never only a color.
 *
 * The line is drawn when the text fits on one line. Text that wraps gets a CSS
 * underline with the same three shapes, running on from line to line.
 *
 * The line redraws by itself when `stage` changes while the word is on screen,
 * and never on page load. Set `draw` for a word the learner has just saved. In a
 * list, give each word its own `key`, or one word's line redraws for another.
 *
 * Always write the stage near the word. Pass `labelled` when it is right beside
 * it, so a screen reader doesn't hear it twice.
 *
 * Styles live in globals.css (`.word-mark`).
 */
export function WordMark({
  stage,
  draw = false,
  labelled = false,
  children,
}: {
  stage: VocabStatus;
  draw?: boolean;
  labelled?: boolean;
  children: ReactNode;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const [wraps, setWraps] = useState(false);
  const [shown, setShown] = useState(stage);
  // On only while the line is being drawn, so it isn't drawn again when a hidden
  // step of the page is shown.
  const [drawing, setDrawing] = useState(draw);

  if (shown !== stage) {
    setShown(stage);
    setDrawing(true);
  }

  useEffect(() => {
    if (!box.current) return;
    // Also runs once at the start, before the first paint that follows.
    const observer = new ResizeObserver(() => {
      const tops = Array.from(text.current?.getClientRects() ?? [], (r) => Math.round(r.top));
      setWraps(new Set(tops).size > 1);
    });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  return (
    <span
      ref={box}
      className="word-mark"
      data-stage={stage}
      data-wraps={wraps || undefined}
      data-draw={drawing || undefined}
      onAnimationEnd={() => setDrawing(false)}
    >
      <span ref={text} className="word-mark-text">
        {children}
      </span>
      {!wraps && (
        <svg key={stage} viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
          {stage === "new" && <path className="dots" d="M2 5.4C30 4.4 70 6.2 98 5" />}
          {stage === "reviewing" && (
            <>
              <path className="thin" d="M1 6C30 5 65 6.8 99 5.4" />
              <path className="thick" d="M2 5.6C18 4.6 36 6.4 52 5.4" />
            </>
          )}
          {stage === "mastered" && <path className="thick" d="M2 5.8C22 4.2 46 7 66 5.2S90 5.6 98 4.6" />}
        </svg>
      )}
      {!labelled && <span className="sr-only">, saved word, {stage}</span>}
    </span>
  );
}
