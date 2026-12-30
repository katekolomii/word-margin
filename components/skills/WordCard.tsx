"use client";

import { AiError } from "./AiError";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { Notice } from "@/components/ui/Notice";
import { WordMark } from "@/components/ui/WordMark";
import type { VocabStatus } from "@/lib/vocab";
import type { WordSelection } from "@/lib/skills/ai";

/** A looked-up word: meaning, example and, once saved, its stage. */
export function WordCard({
  sel,
  stage,
  error,
  canReview,
  onSave,
  onReview,
  onRetry,
  onClose,
}: {
  sel: WordSelection;
  /** The word's stage, or null while it isn't saved. */
  stage: VocabStatus | null;
  /** Why the last save or change failed. */
  error: string | null;
  /** False while the word is still being saved. */
  canReview: boolean;
  onSave: () => void;
  onReview: () => void;
  onRetry: () => void;
  onClose: () => void;
}) {
  const { word, data } = sel;
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 font-reading">
          <span className="min-w-0 break-words text-xl font-medium text-text">
            {stage ? (
              <WordMark stage={stage} labelled>
                {word}
              </WordMark>
            ) : (
              word
            )}
          </span>
          {data?.pos && <em className="text-sm lowercase text-text3">{data.pos}</em>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close note"
          className="-mr-2 -mt-1 flex size-9 shrink-0 items-center justify-center rounded-full text-text3 hover:bg-bg3 hover:text-text"
        >
          <Icon name="x" size={16} />
        </button>
      </div>

      {/* Stays on the page while the meaning loads, so it is read out when it arrives. */}
      <div aria-live="polite">
        {sel.error ? (
          <AiError message={sel.error} onRetry={onRetry} style={{ marginTop: 12 }} />
        ) : sel.loading || !data ? (
          <p className="mt-2 flex items-center gap-2 text-sm text-text3">
            <span className="ls-spin size-3.5 rounded-full border-2 border-border border-t-rose" />
            Looking up…
          </p>
        ) : (
          <>
            {data.phonetic && <p className="mt-1 text-sm text-text3">{data.phonetic}</p>}
            <p className="mt-2 font-reading text-base leading-6 text-text">{data.definition}</p>
            {data.example && (
              <p className="mt-2 font-reading text-sm leading-6 text-text2">“{data.example}”</p>
            )}
          </>
        )}
      </div>

      {stage ? (
        <>
          <p role="status" className="mt-3 flex items-center gap-2 text-sm text-text2">
            <Icon name="check" size={16} />
            Saved · {stage}
          </p>
          {stage === "new" && (
            <Button variant="soft" size="sm" className="mt-3" onClick={onReview} disabled={!canReview}>
              Mark as reviewing
            </Button>
          )}
        </>
      ) : (
        <Button
          variant="soft"
          size="sm"
          className="mt-3"
          onClick={onSave}
          // Nothing to save until there is a real definition.
          disabled={!data}
        >
          <Icon name="bookmark" size={16} />
          Save word
        </Button>
      )}
      {error && (
        <div className="mt-3">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
    </div>
  );
}
