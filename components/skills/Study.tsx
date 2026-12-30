"use client";

import type { ReactNode } from "react";
import { MarginLayout } from "@/components/ui/MarginLayout";
import { Notice } from "@/components/ui/Notice";
import { PageHeader, PageShell } from "@/components/ui/PageHeader";
import { PageTurn } from "@/components/ui/PageTurn";
import { WordMark } from "@/components/ui/WordMark";
import { Button } from "./Button";
import { QuizPanel } from "./Quiz";
import { Stepper, type Step } from "./Stepper";
import { Tutor } from "./Tutor";
import { ADD, QUIZ, STUDY, TUTOR, type StudyState } from "./useStudy";
import { WordCard } from "./WordCard";

/**
 * The page of Reading and Listening. One step shows at a time; the learner can
 * open any step they have reached. Opened steps stay mounted, so a video or a
 * half-written question is still there on the way back.
 */
export function Study({
  study,
  title,
  steps,
  onStep,
  form,
  source,
  error,
  lastPart,
  children,
}: {
  study: StudyState;
  title: string;
  steps: Step[];
  onStep: (step: number) => void;
  /** Step 1. */
  form: ReactNode;
  /** What is being studied, for the line that replaces the form. */
  source: string;
  error: string | null;
  /** The end of the text, as the tutor's suggestion names it. */
  lastPart: string;
  /** Step 2: the text or the player. */
  children: ReactNode;
}) {
  const { session, step, reached, words, quiz, tutor } = study;
  return (
    <PageShell>
      <div onClick={words.close}>
        <MarginLayout>
          <PageHeader title={title} />
          <Stepper steps={steps} current={step} reached={reached} onStep={onStep} />
          {session && step !== ADD && (
            <p className="mb-8 flex flex-wrap items-center gap-x-2 border-y border-border2 py-1 text-sm text-text2">
              {source} · {session.text.trim().split(/\s+/).length} words · {session.level} ·
              <button
                type="button"
                onClick={() => onStep(ADD)}
                className="min-h-9 rounded-sm font-bold text-rose hover:text-indigo"
              >
                Change
              </button>
            </p>
          )}
          {error && (
            <div className="mb-6">
              <Notice tone="error">{error}</Notice>
            </div>
          )}

          <PageTurn turning={study.turning} leaf={form} onTurned={study.onTurned}>
            <div hidden={step !== ADD}>{form}</div>

            {session && (
              <>
                <div hidden={step !== STUDY}>
                  {children}
                  {words.saved.length > 0 && <SavedHere words={words} />}
                  <Button className="mt-10" onClick={() => onStep(QUIZ)}>
                    Go to the quiz
                  </Button>
                </div>
                <div hidden={step !== QUIZ}>
                  <QuizPanel {...quiz} />
                  {quiz.finished ? (
                    <Button className="mt-6" onClick={() => onStep(TUTOR)}>
                      Ask the tutor
                    </Button>
                  ) : (
                    <p className="mt-6 text-sm text-text2">Answer every question to open the tutor.</p>
                  )}
                </div>
                <div hidden={step !== TUTOR}>
                  <Tutor {...tutor} word={words.lastWord} lastPart={lastPart} />
                </div>
              </>
            )}
          </PageTurn>
        </MarginLayout>
      </div>
    </PageShell>
  );
}

/** The note of the selected word, for `LookupText`. */
export function studyNote(words: StudyState["words"]) {
  if (!words.sel) return null;
  return (
    <WordCard
      sel={words.sel}
      stage={words.stageOf(words.sel.word)}
      error={words.error}
      canReview={words.canReview}
      onSave={words.save}
      onReview={words.markReviewing}
      onRetry={words.retry}
      onClose={words.close}
    />
  );
}

function SavedHere({ words }: { words: StudyState["words"] }) {
  return (
    <section aria-labelledby="saved-here" className="mt-10 border-t border-border2 pt-6">
      <h3 id="saved-here" className="text-sm font-bold text-text">
        Saved from this text
      </h3>
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-3">
        {words.saved.map((word) => {
          const stage = words.stageOf(word) ?? "new";
          return (
            <li key={word} className="flex items-baseline gap-2">
              <span className="font-reading text-lg text-text">
                <WordMark stage={stage} labelled>
                  {word}
                </WordMark>
              </span>
              <span className="text-xs text-text3">{stage}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
