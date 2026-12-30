"use client";

import { useState, type ReactNode } from "react";

/** `turn()` starts the page turn, unless the learner prefers less motion. */
export function usePageTurn() {
  const [turning, setTurning] = useState(false);
  return {
    turning,
    turn: () => setTurning(!window.matchMedia("(prefers-reduced-motion: reduce)").matches),
    onTurned: () => setTurning(false),
  };
}

/**
 * Shows `children`. While `turning`, the page before them (`leaf`) turns away on
 * its left edge, in 420ms. Styles: globals.css (`.page-turn`).
 */
export function PageTurn({
  turning,
  leaf,
  onTurned,
  children,
}: {
  turning: boolean;
  leaf: ReactNode;
  onTurned: () => void;
  children: ReactNode;
}) {
  return (
    <div className="page-turn" data-turning={turning || undefined}>
      {turning && (
        <div
          key="leaf"
          className="page-leaf"
          inert
          onAnimationEnd={(e) => e.target === e.currentTarget && onTurned()}
        >
          {leaf}
        </div>
      )}
      <div key="page">{children}</div>
    </div>
  );
}
