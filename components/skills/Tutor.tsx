"use client";

import { useEffect, useRef, useState } from "react";
import { AiError } from "./AiError";
import { Icon } from "./Icon";
import type { TutorMessage } from "@/lib/skills/ai";
import { APP_NAME } from "@/lib/brand";

const SUGGESTIONS = [
  "What does “austere” mean in context?",
  "Give me a harder text",
  "Explain the final paragraph",
];

/** AI tutor chat that unlocks after the quiz is complete. */
export function Tutor({
  unlocked,
  messages,
  onSend,
  thinking,
  error,
  onRetry,
  total,
}: {
  unlocked: boolean;
  messages: TutorMessage[];
  onSend: (text: string) => void;
  thinking: boolean;
  /** Why the last question got no answer, if it failed. */
  error: string | null;
  onRetry: () => void;
  total: number;
}) {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, thinking, error]);

  function send(text?: string) {
    const t = (text ?? input).trim();
    if (!t || thinking) return;
    onSend(t);
    setInput("");
  }

  return (
    <div>
      <div style={LABEL}>Step 4 — Ask your tutor</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 21, color: "var(--text)" }}>AI tutor</h2>
        {!unlocked && (
          <span style={{ fontSize: 11, fontWeight: 600, color: "var(--rose)", background: "var(--rose-dim)", borderRadius: "var(--radius-full)", padding: "3px 10px" }}>
            unlocks after quiz
          </span>
        )}
      </div>

      <div
        style={{
          position: "relative",
          background: "var(--bg2)",
          border: ".5px solid var(--border)",
          borderRadius: "var(--radius-xl)",
          padding: 16,
          boxShadow: "var(--shadow-sm)",
          display: "flex",
          flexDirection: "column",
          minHeight: 360,
        }}
      >
        {!unlocked && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "var(--radius-xl)",
              background: "rgba(255,255,255,.7)",
              backdropFilter: "blur(2px)",
              display: "grid",
              placeItems: "center",
              zIndex: 2,
              textAlign: "center",
              padding: 24,
            }}
          >
            <div>
              <div style={{ width: 46, height: 46, margin: "0 auto 12px", borderRadius: "50%", background: "var(--violet-dim)", display: "grid", placeItems: "center" }}>
                <Icon name="listening" size={22} style={{ color: "var(--violet)" }} />
              </div>
              <div style={{ fontFamily: "var(--font-serif)", fontSize: 17, color: "var(--text)", marginBottom: 4 }}>
                Finish the quiz to chat
              </div>
              <div style={{ fontSize: 12.5, color: "var(--text3)", maxWidth: 220 }}>
                Answer all {total} questions and your tutor will discuss the passage with you.
              </div>
            </div>
          </div>
        )}

        <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12, marginBottom: 12 }}>
          {messages.map((m, i) =>
            m.role === "tutor" ? (
              <div key={i} style={{ alignSelf: "flex-start", maxWidth: "92%" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 4 }}>
                  <Icon name="flame" size={11} style={{ color: "var(--violet)" }} />
                  <span style={{ fontSize: 10.5, fontWeight: 600, color: "var(--violet)" }}>{APP_NAME} tutor</span>
                </div>
                <div style={{ background: "var(--bg)", border: ".5px solid var(--border2)", borderRadius: "4px 13px 13px 13px", padding: "11px 14px", fontSize: 13, color: "var(--text)", lineHeight: 1.6 }}>
                  {m.text}
                </div>
              </div>
            ) : (
              <div key={i} style={{ alignSelf: "flex-end", maxWidth: "92%", background: "var(--violet-dim)", border: ".5px solid var(--violet-border)", borderRadius: "13px 4px 13px 13px", padding: "11px 14px", fontSize: 13, color: "var(--text)", lineHeight: 1.6 }}>
                {m.text}
              </div>
            ),
          )}
          {thinking && (
            <div style={{ alignSelf: "flex-start" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 4 }}>
                <Icon name="flame" size={11} style={{ color: "var(--violet)" }} />
                <span style={{ fontSize: 10.5, fontWeight: 600, color: "var(--violet)" }}>{APP_NAME} tutor</span>
              </div>
              <div style={{ background: "var(--bg)", border: ".5px solid var(--border2)", borderRadius: "4px 13px 13px 13px", padding: "13px 16px", display: "flex", gap: 4 }}>
                {[0, 1, 2].map((d) => (
                  <span key={d} className="ls-dot" style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--text3)", animationDelay: d * 0.15 + "s" }} />
                ))}
              </div>
            </div>
          )}
          {error && !thinking && <AiError message={error} onRetry={onRetry} />}
        </div>

        {unlocked && (
          <div style={{ display: "flex", gap: 7, flexWrap: "wrap", marginBottom: 10 }}>
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                disabled={thinking}
                style={{ fontSize: 11.5, fontFamily: "var(--font-sans)", color: "var(--text2)", background: "var(--bg)", border: ".5px solid var(--border)", borderRadius: "var(--radius-full)", padding: "5px 11px", cursor: "pointer" }}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        <div style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--bg)", border: ".5px solid var(--border)", borderRadius: "var(--radius-full)", padding: "5px 5px 5px 16px" }}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") send();
            }}
            disabled={!unlocked || thinking}
            placeholder="Ask anything about this passage…"
            style={{ flex: 1, border: 0, outline: 0, background: "transparent", fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--text)" }}
          />
          <button
            onClick={() => send()}
            disabled={!unlocked || thinking || !input.trim()}
            style={{ width: 34, height: 34, flexShrink: 0, borderRadius: "50%", border: 0, background: "var(--violet)", color: "#fff", display: "grid", placeItems: "center", cursor: "pointer", opacity: !unlocked || !input.trim() ? 0.4 : 1 }}
          >
            <Icon name="chevronUp" size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

const LABEL = {
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: ".12em",
  textTransform: "uppercase" as const,
  color: "var(--text3)",
  marginBottom: 12,
};
