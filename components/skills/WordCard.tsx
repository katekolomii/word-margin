"use client";

import { AiError } from "./AiError";
import { Icon } from "./Icon";
import type { WordSelection } from "@/lib/skills/ai";

/** Inline click-to-define card shown under the passage / transcript. */
export function WordCard({
  sel,
  saved,
  onSave,
  onRetry,
}: {
  sel: WordSelection;
  saved: string[];
  onSave: (word: string) => void;
  onRetry: () => void;
}) {
  const isSaved = saved.some((w) => w.toLowerCase() === sel.word.toLowerCase());
  // Nothing to save until there is a real definition.
  const canSave = !isSaved && !!sel.data;
  return (
    <div
      className="anim-fade-up"
      style={{
        marginTop: 16,
        background: "var(--bg)",
        border: ".5px solid var(--border)",
        borderRadius: "var(--radius-lg)",
        padding: "16px 18px",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ fontFamily: "var(--font-serif)", fontSize: 21, color: "var(--text)" }}>
          {sel.word}
        </div>
        <button
          onClick={() => onSave(sel.word)}
          disabled={!canSave}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            fontSize: 11.5,
            fontFamily: "var(--font-sans)",
            border: ".5px solid var(--rose-border)",
            background: "var(--rose-dim)",
            color: "var(--rose)",
            borderRadius: "var(--radius-full)",
            padding: "4px 10px",
            cursor: canSave ? "pointer" : "default",
            opacity: canSave || isSaved ? 1 : 0.5,
          }}
        >
          <Icon name={isSaved ? "check" : "bookmark"} size={12} />
          {isSaved ? "Saved" : "Save word"}
        </button>
      </div>
      {sel.error ? (
        <AiError message={sel.error} onRetry={onRetry} style={{ marginTop: 10 }} />
      ) : sel.loading || !sel.data ? (
        <div
          style={{
            fontSize: 13,
            color: "var(--text3)",
            padding: "8px 0",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span
            className="ls-spin"
            style={{
              width: 13,
              height: 13,
              border: "2px solid var(--border)",
              borderTopColor: "var(--violet)",
              borderRadius: "50%",
            }}
          />{" "}
          Looking up…
        </div>
      ) : (
        <>
          <div style={{ display: "flex", gap: 10, alignItems: "baseline", margin: "4px 0 9px" }}>
            {sel.data.pos ? (
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  letterSpacing: ".08em",
                  textTransform: "uppercase",
                  color: "var(--text3)",
                }}
              >
                {sel.data.pos}
              </span>
            ) : null}
            {sel.data.phonetic ? (
              <span style={{ fontSize: 13, color: "var(--text3)", fontStyle: "italic" }}>
                {sel.data.phonetic}
              </span>
            ) : null}
          </div>
          <div
            style={{
              fontSize: 14,
              color: "var(--text)",
              lineHeight: 1.6,
              marginBottom: sel.data.example ? 12 : 0,
            }}
          >
            {sel.data.definition}
          </div>
          {sel.data.example ? (
            <div
              style={{
                fontSize: 13.5,
                color: "var(--text2)",
                fontStyle: "italic",
                fontFamily: "var(--font-serif)",
                lineHeight: 1.6,
                borderLeft: "2px solid var(--violet-border)",
                paddingLeft: 12,
              }}
            >
              “{sel.data.example}”
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
