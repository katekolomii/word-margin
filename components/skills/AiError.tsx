"use client";

import type { CSSProperties } from "react";
import { Button } from "./Button";

/** Inline "the AI call failed" notice with a retry button. */
export function AiError({
  message,
  onRetry,
  style,
}: {
  message: string;
  onRetry: () => void;
  style?: CSSProperties;
}) {
  return (
    <div
      role="alert"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 10,
        padding: "10px 14px",
        borderRadius: "var(--radius-md)",
        border: ".5px solid var(--rose-border)",
        background: "var(--rose-dim)",
        color: "var(--rose)",
        fontSize: 13,
        lineHeight: 1.5,
        ...style,
      }}
    >
      <span>{message}</span>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
