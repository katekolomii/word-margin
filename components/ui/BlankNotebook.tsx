"use client";

import { useEffect, useRef } from "react";

/**
 * The blank notebook for empty screens. The drawing is loaded only when it is
 * shown. Its pages move under the pointer and nowhere else, and stay still when
 * the learner prefers less motion.
 */
export function BlankNotebook() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let undo: (() => void) | undefined;
    let gone = false;
    void import("./notebook/notebook-figure.mjs").then(({ HL, notebook }) => {
      const stage = host.current;
      if (gone || !stage) return;
      HL.inject(document);
      const svg = HL.mk("svg", { viewBox: "0 0 400 320", "aria-hidden": "true" }, stage);
      const figure = notebook.mount({ stage, svg, read: { textContent: "" } }, notebook.range[1]);
      undo = () => {
        figure.destroy();
        svg.remove();
      };
    });
    return () => {
      gone = true;
      undo?.();
    };
  }, []);

  return (
    <div
      ref={host}
      className="notebook"
      data-hairline="notebook"
      role="img"
      aria-label="An open notebook with blank pages"
    />
  );
}
