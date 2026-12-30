"use client";

import { Icon } from "./Icon";
import { Button } from "./Button";
import { SectionTitle } from "@/components/ui/PageHeader";
import type { QuizQuestion } from "@/lib/skills/ai";

/** Comprehension quiz: a question opens once the one before it is answered. */
export function QuizPanel({
  questions,
  answers,
  score,
  finished,
  onAnswer,
  open,
  setOpen,
}: {
  questions: QuizQuestion[];
  answers: Record<number, number>;
  /** Correct answers so far. */
  score: number;
  finished: boolean;
  onAnswer: (qi: number, oi: number) => void;
  open: number;
  setOpen: (n: number) => void;
}) {
  const answered = Object.keys(answers).length;
  return (
    <section aria-labelledby="quiz-title">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <SectionTitle id="quiz-title" step={2}>
          Check your understanding
        </SectionTitle>
        <span className="whitespace-nowrap text-sm tabular-nums text-text3">
          {answered} of {questions.length} answered
        </span>
      </div>
      <ol className="divide-y divide-border2 border-y border-border2">
        {questions.map((q, qi) => {
          const locked = qi > answered;
          const isOpen = open === qi && !locked;
          const picked = answers[qi];
          const done = picked !== undefined;
          const right = picked === q.correct;
          return (
            <li key={qi}>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? -1 : qi)}
                disabled={locked}
                aria-expanded={isOpen}
                className={`flex min-h-12 w-full items-center justify-between gap-3 py-3 text-left text-base ${
                  locked ? "text-text3" : "text-text hover:text-rose"
                } ${isOpen ? "font-bold" : ""}`}
              >
                <span>
                  {q.q}
                  {locked && <span className="sr-only">, opens after the question before it</span>}
                </span>
                {!locked && (
                  <Icon
                    name={isOpen ? "chevronUp" : "chevronRight"}
                    size={16}
                    className="shrink-0 text-text3"
                  />
                )}
              </button>

              {isOpen && (
                <div className="pb-5">
                  <div role="group" aria-label="Answers" className="flex flex-col gap-2">
                    {q.options.map((option, oi) => {
                      const isCorrect = done && oi === q.correct;
                      const isWrong = done && oi === picked && !right;
                      return (
                        <button
                          key={oi}
                          type="button"
                          // Stays focusable after the answer, so the keyboard keeps its place.
                          aria-disabled={done || undefined}
                          onClick={() => !done && onAnswer(qi, oi)}
                          className={[
                            "flex min-h-11 w-full items-center gap-3 rounded-md border px-3 py-2 text-left text-base text-text transition-colors duration-150",
                            isCorrect
                              ? "border-green bg-green-dim"
                              : isWrong
                                ? "border-error bg-error-dim"
                                : done
                                  ? "cursor-default border-border"
                                  : "border-field hover:border-rose hover:bg-bg3",
                          ].join(" ")}
                        >
                          <span
                            className={[
                              "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold",
                              isCorrect
                                ? "border-green bg-green text-white"
                                : isWrong
                                  ? "border-error bg-error text-white"
                                  : "border-field text-text2",
                            ].join(" ")}
                          >
                            {isCorrect || isWrong ? (
                              <Icon name={isCorrect ? "check" : "x"} size={14} />
                            ) : (
                              "ABCD"[oi]
                            )}
                          </span>
                          <span>
                            {option}
                            {isCorrect && <span className="sr-only">, correct answer</span>}
                            {isWrong && <span className="sr-only">, your answer</span>}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div role="status">
                    {done && (
                      <div className="mt-4">
                        <p className={`flex items-center gap-2 text-sm font-bold ${right ? "text-green" : "text-error"}`}>
                          <Icon name={right ? "check" : "x"} size={16} />
                          {right ? "Correct" : "Not quite"} · {q.level}
                        </p>
                        <p className="mt-1 text-base text-text2">
                          {q.why ?? (
                            <>
                              Look back at the passage — it directly states that{" "}
                              <strong className="text-text">{q.options[q.correct]}</strong>.
                            </>
                          )}
                        </p>
                      </div>
                    )}
                  </div>
                  {done && qi + 1 < questions.length && (
                    <Button variant="soft" size="sm" className="mt-3" onClick={() => setOpen(qi + 1)}>
                      Next
                      <Icon name="chevronRight" size={16} />
                    </Button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <p role="status" className="mt-4 text-base text-text">
        {finished ? (
          <strong>
            Your score: {score} of {questions.length}
          </strong>
        ) : (
          answered > 0 && `${score} correct so far`
        )}
      </p>
    </section>
  );
}
