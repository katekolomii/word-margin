"use client";

import type { CSSProperties } from "react";
import { Icon } from "./Icon";
import type { QuizQuestion } from "@/lib/skills/ai";

/** Sequential-unlock comprehension quiz with inline rationale. */
export function QuizPanel({
  questions,
  answers,
  onAnswer,
  open,
  setOpen,
}: {
  questions: QuizQuestion[];
  answers: Record<number, number>;
  onAnswer: (qi: number, oi: number) => void;
  open: number;
  setOpen: (n: number) => void;
}) {
  const answered = Object.keys(answers).length;
  return (
    <div>
      <div style={LABEL}>Step 3 — Comprehension quiz</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 14 }}>
        <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 21, color: "var(--text)" }}>
          Check your understanding
        </h2>
        <span style={{ fontSize: 13, color: "var(--text3)" }}>
          {answered} / {questions.length}
        </span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {questions.map((q, qi) => {
          const locked = qi > answered;
          const isOpen = open === qi && !locked;
          const picked = answers[qi];
          const answeredQ = picked !== undefined;
          return (
            <div
              key={qi}
              style={{
                background: "var(--bg2)",
                border: ".5px solid " + (isOpen ? "var(--violet-border)" : "var(--border)"),
                borderRadius: "var(--radius-lg)",
                overflow: "hidden",
                opacity: locked ? 0.55 : 1,
              }}
            >
              <button
                onClick={() => !locked && setOpen(isOpen ? -1 : qi)}
                disabled={locked}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  padding: "14px 16px",
                  border: 0,
                  background: "transparent",
                  cursor: locked ? "default" : "pointer",
                  textAlign: "left",
                  fontFamily: "var(--font-sans)",
                }}
              >
                <span style={{ fontSize: 14, fontWeight: 500, color: "var(--text)", lineHeight: 1.4 }}>
                  {q.q}
                </span>
                <Icon
                  name={locked ? "bookmark" : isOpen ? "chevronUp" : "chevronRight"}
                  size={15}
                  style={{ color: "var(--text3)", flexShrink: 0 }}
                />
              </button>
              {isOpen && (
                <div style={{ padding: "0 16px 16px" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {q.options.map((opt, oi) => {
                      const letter = "ABCD"[oi];
                      const isPicked = picked === oi;
                      const isCorrect = oi === q.correct;
                      let rowBg = "var(--bg)";
                      let rowBorder = ".5px solid var(--border2)";
                      let circBg = "var(--bg2)";
                      let circColor = "var(--text3)";
                      let circBorder = ".5px solid var(--border)";
                      if (answeredQ) {
                        if (isCorrect) {
                          rowBg = "var(--violet-dim)";
                          rowBorder = ".5px solid var(--violet-border)";
                          circBg = "var(--violet)";
                          circColor = "#fff";
                          circBorder = "0";
                        } else if (isPicked) {
                          rowBg = "var(--rose-dim)";
                          rowBorder = ".5px solid var(--rose-border)";
                          circBg = "var(--rose)";
                          circColor = "#fff";
                          circBorder = "0";
                        }
                      }
                      return (
                        <button
                          key={oi}
                          onClick={() => !answeredQ && onAnswer(qi, oi)}
                          disabled={answeredQ}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 11,
                            padding: "10px 12px",
                            borderRadius: "var(--radius-md)",
                            border: rowBorder,
                            background: rowBg,
                            cursor: answeredQ ? "default" : "pointer",
                            textAlign: "left",
                            fontFamily: "var(--font-sans)",
                            width: "100%",
                            transition: "all .14s",
                          }}
                          onMouseEnter={(e) => {
                            if (!answeredQ) e.currentTarget.style.borderColor = "var(--violet)";
                          }}
                          onMouseLeave={(e) => {
                            if (!answeredQ) e.currentTarget.style.borderColor = "var(--border2)";
                          }}
                        >
                          <span
                            style={{
                              width: 22,
                              height: 22,
                              flexShrink: 0,
                              borderRadius: "50%",
                              background: circBg,
                              color: circColor,
                              border: circBorder,
                              display: "grid",
                              placeItems: "center",
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            {letter}
                          </span>
                          <span style={{ fontSize: 13.5, color: "var(--text)" }}>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                  {answeredQ && (
                    <div className="anim-fade-up">
                      <div
                        style={{
                          marginTop: 12,
                          background: "var(--bg)",
                          border: ".5px solid var(--border2)",
                          borderRadius: "var(--radius-md)",
                          padding: "12px 14px",
                        }}
                      >
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            fontSize: 11.5,
                            fontWeight: 700,
                            color: picked === q.correct ? "var(--green)" : "var(--rose)",
                            marginBottom: 6,
                          }}
                        >
                          <Icon name={picked === q.correct ? "check" : "x"} size={13} />{" "}
                          {picked === q.correct ? "Correct" : "Not quite"} · {q.level}
                        </span>
                        <p style={{ fontSize: 12.5, color: "var(--text2)", lineHeight: 1.6, margin: 0 }}>
                          {q.why ?? (
                            <>
                              Look back at the passage — it directly states that{" "}
                              <strong style={{ color: "var(--text)" }}>{q.options[q.correct]}</strong>.
                            </>
                          )}
                        </p>
                      </div>
                      {qi + 1 < questions.length && (
                        <button
                          onClick={() => setOpen(qi + 1)}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                            marginTop: 10,
                            marginLeft: "auto",
                            padding: "8px 14px",
                            borderRadius: "var(--radius-full)",
                            border: ".5px solid var(--violet-border)",
                            background: "var(--violet-dim)",
                            color: "var(--violet)",
                            fontSize: 12.5,
                            fontWeight: 600,
                            fontFamily: "var(--font-sans)",
                            cursor: "pointer",
                          }}
                        >
                          Next <Icon name="chevronRight" size={13} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const LABEL: CSSProperties = {
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: ".12em",
  textTransform: "uppercase",
  color: "var(--text3)",
  marginBottom: 12,
};
