"use client";

import { useState } from "react";
import { Icon } from "@/components/skills/Icon";
import { Button } from "@/components/skills/Button";
import { Stepper, type Step } from "@/components/skills/Stepper";
import { ScoreRing, FlipCard } from "@/components/skills/Feedback";
import { checkWriting, type WritingFeedback } from "@/lib/skills/ai";

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const TOPICS = [
  "Describe a place that feels like home, and explain why.",
  "Should remote work replace the traditional office? Argue your view.",
  "Write about a decision you regret and what it taught you.",
  "Is it better to be a generalist or a specialist? Defend your position.",
  "Describe a tradition from your culture to someone who has never seen it.",
];

const LABEL = {
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: ".12em",
  textTransform: "uppercase" as const,
  color: "var(--text3)",
  marginBottom: 12,
};

const STEPS: Step[] = [
  { key: "topic", label: "Choose topic", icon: "grid" },
  { key: "write", label: "Write", icon: "writing" },
  { key: "feedback", label: "AI feedback", icon: "grid" },
  { key: "cards", label: "Save cards", icon: "bookmark" },
];

function Dropdown({ topic, setTopic }: { topic: string; setTopic: (t: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: "relative" }} onClick={(e) => e.stopPropagation()}>
      <button
        onClick={() => setOpen((o) => !o)}
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, width: "100%", padding: "13px 16px", borderRadius: "var(--radius-lg)", border: ".5px solid var(--border)", background: "var(--bg2)", cursor: "pointer", fontFamily: "var(--font-sans)", fontSize: 14, color: topic ? "var(--text)" : "var(--text3)", textAlign: "left" }}
      >
        <span>{topic || "Choose a writing prompt…"}</span>
        <Icon name={open ? "chevronUp" : "chevronRight"} size={15} style={{ color: "var(--text3)", flexShrink: 0 }} />
      </button>
      {open && (
        <div style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, right: 0, zIndex: 20, background: "var(--bg2)", border: ".5px solid var(--border)", borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-lg)", padding: 6 }}>
          {TOPICS.map((t) => (
            <div
              key={t}
              onClick={() => {
                setTopic(t);
                setOpen(false);
              }}
              style={{ padding: "10px 12px", borderRadius: "var(--radius-md)", cursor: "pointer", fontSize: 13.5, color: topic === t ? "var(--violet)" : "var(--text2)", background: topic === t ? "var(--violet-dim)" : "transparent" }}
              onMouseEnter={(e) => {
                if (topic !== t) e.currentTarget.style.background = "var(--bg)";
              }}
              onMouseLeave={(e) => {
                if (topic !== t) e.currentTarget.style.background = "transparent";
              }}
            >
              {t}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function WritingView() {
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState("B2");
  const [text, setText] = useState("");
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState<WritingFeedback | null>(null);
  const [added, setAdded] = useState<Record<number, boolean>>({});
  const [dismissed, setDismissed] = useState<Record<number, boolean>>({});

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const stage = !topic ? "topic" : !feedback ? "write" : "feedback";
  const current = ["topic", "write", "feedback", "cards"].indexOf(stage);

  async function check() {
    if (!text.trim()) return;
    setChecking(true);
    const fb = await checkWriting(topic, text, level);
    setFeedback(fb);
    setAdded({});
    setDismissed({});
    setChecking(false);
    setTimeout(() => {
      const el = document.getElementById("wr-feedback");
      if (el) window.scrollTo({ top: el.offsetTop - 20, behavior: "smooth" });
    }, 60);
  }

  return (
    <main style={{ margin: "0 auto", width: "100%", maxWidth: 920, padding: "40px 48px 132px" }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--text3)", marginBottom: 6 }}>Writing</div>
      <h1 style={{ fontFamily: "var(--font-serif)", fontSize: 36, color: "var(--text)", marginBottom: 24 }}>
        Write, refine, <em style={{ fontStyle: "italic", color: "var(--rose)" }}>master.</em>
      </h1>

      <Stepper steps={STEPS} current={current} />

      <div style={LABEL}>Step 1 — Choose a topic</div>
      <Dropdown topic={topic} setTopic={setTopic} />

      {topic && (
        <div style={{ marginTop: 24 }}>
          <div style={LABEL}>Step 2 — Your response</div>
          <div style={{ background: "var(--bg2)", border: ".5px solid var(--border)", borderRadius: "var(--radius-xl)", overflow: "hidden", boxShadow: "var(--shadow-sm)" }}>
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "18px 22px", borderBottom: ".5px solid var(--border2)", background: "var(--bg)" }}>
              <Icon name="writing" size={18} style={{ color: "var(--violet)", marginTop: 2, flexShrink: 0 }} />
              <div style={{ fontFamily: "var(--font-serif)", fontSize: 18, color: "var(--text)", lineHeight: 1.4 }}>{topic}</div>
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write your response here…"
              style={{ width: "100%", minHeight: 180, border: 0, outline: 0, resize: "vertical", padding: "20px 22px", boxSizing: "border-box", fontFamily: "var(--font-sans)", fontSize: 15, lineHeight: 1.7, color: "var(--text)", background: "transparent" }}
            />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderTop: ".5px solid var(--border2)" }}>
              <div style={{ display: "flex", gap: 4 }}>
                {LEVELS.map((l) => (
                  <button
                    key={l}
                    onClick={() => setLevel(l)}
                    style={{ fontSize: 12, fontWeight: 600, padding: "4px 9px", borderRadius: "var(--radius-sm)", cursor: "pointer", fontFamily: "var(--font-sans)", border: ".5px solid " + (level === l ? "var(--violet-border)" : "transparent"), background: level === l ? "var(--violet-dim)" : "transparent", color: level === l ? "var(--violet)" : "var(--text3)" }}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <span style={{ fontSize: 12, color: "var(--text3)" }}>{words} words</span>
                <Button variant="primary" onClick={check} disabled={checking || !text.trim()}>
                  <Icon name={checking ? "clock" : "check"} size={15} /> {checking ? "Checking…" : "Check my writing"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {feedback && (
        <div id="wr-feedback" style={{ marginTop: 36 }}>
          <div style={LABEL}>Step 3 — AI feedback</div>
          <div style={{ display: "flex", gap: 18, alignItems: "center", background: "var(--bg2)", border: ".5px solid var(--border)", borderRadius: "var(--radius-xl)", padding: "20px 24px", marginBottom: 24, boxShadow: "var(--shadow-sm)" }}>
            <ScoreRing score={feedback.score} />
            <div>
              <div style={{ fontFamily: "var(--font-serif)", fontSize: 19, color: "var(--text)", marginBottom: 4 }}>Grammar accuracy</div>
              <p style={{ fontSize: 13.5, color: "var(--text2)", lineHeight: 1.6, margin: 0 }}>{feedback.summary}</p>
            </div>
          </div>

          {feedback.corrections.length > 0 && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 14 }}>
                <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 20, color: "var(--text)" }}>Correction cards</h2>
                <span style={{ fontSize: 12, color: "var(--text3)" }}>Flip a card, then add it to your review deck or dismiss</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 16 }}>
                {feedback.corrections.map((c, i) => (
                  <FlipCard
                    key={i}
                    card={c}
                    added={!!added[i]}
                    dismissed={!!dismissed[i]}
                    onAdd={() => setAdded((a) => ({ ...a, [i]: true }))}
                    onDismiss={() => setDismissed((d) => ({ ...d, [i]: true }))}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </main>
  );
}
