import type { ReactNode } from "react";

/**
 * Main text up to 680px with a 280px margin on its right.
 *
 * A `MarginNote` inside the text sits in that margin, level with the line before
 * it. When the text would get narrower than 560px there is no margin, and the
 * note opens under that line instead. Styles: globals.css (`.margin-layout`).
 */
export function MarginLayout({ children }: { children: ReactNode }) {
  return (
    <div className="margin-layout">
      <div className="margin-text">{children}</div>
    </div>
  );
}

/** Put it straight after the line it explains. */
export function MarginNote({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="region" aria-label={label} className="margin-note">
      {children}
    </div>
  );
}
