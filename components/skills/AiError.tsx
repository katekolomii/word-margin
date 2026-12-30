"use client";

import type { CSSProperties } from "react";
import { Notice } from "@/components/ui/Notice";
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
    <Notice
      tone="error"
      style={style}
      action={
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      }
    >
      {message}
    </Notice>
  );
}
