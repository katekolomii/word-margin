"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/skills/Icon";
import { Stepper, type Step } from "@/components/skills/Stepper";
import { ScoreRing, FlipCard } from "@/components/skills/Feedback";
import { checkWriting, type WritingFeedback } from "@/lib/skills/ai";

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const TOPICS = [
  "Describe your typical morning routine.",
  "Talk about a book or film that changed how you think.",
  "Is social media good or bad for society? Explain your view.",
  "Describe your hometown to someone who has never been there.",
  "What skill would you most like to learn, and why?",
];
const TRANSCRIPT =
  "So, my morning routine. I am usually wake up at seven o'clock and I drink a coffee. After that I am going to the gym for one hour. I think exercise give me energy for the all day, so I try to do it every morning before work.";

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
  { key: "record", label: "Record", icon: "speaking" },
  { key: "feedback", label: "AI feedback", icon: "grid" },
  { key: "cards", label: "Save cards", icon: "bookmark" },
];

type Phase = "idle" | "recording" | "transcribing";

function Dropdown({ topic, setTopic }: { topic: string; setTopic: (t: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: "relative" }}>
      <button
        onClick={() => setOpen((o) => !o)}
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, width: "100%", padding: "13px 16px", borderRadius: "var(--radius-lg)", border: ".5px solid var(--border)", background: "var(--bg2)", cursor: "pointer", fontFamily: "var(--font-sans)", fontSize: 14, color: topic ? "var(--text)" : "var(--text3)", textAlign: "left" }}
      >
        <span>{topic || "Choose a speaking prompt…"}</span>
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

function Recorder({
  phase,
  seconds,
  onStart,
  onStop,
}: {
  phase: Phase;
  seconds: number;
  onStart: () => void;
  onStop: () => void;
}) {
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  return (
    <div style={{ background: "var(--bg2)", border: ".5px solid var(--border)", borderRadius: "var(--radius-xl)", padding: "34px 24px", boxShadow: "var(--shadow-sm)", textAlign: "center" }}>
      {phase === "transcribing" ? (
        <div>
          <span className="ls-spin" style={{ width: 30, height: 30, border: "3px solid var(--border)", borderTopColor: "var(--violet)", borderRadius: "50%", display: "inline-block", marginBottom: 14 }} />
          <div style={{ fontFamily: "var(--font-serif)", fontSize: 18, color: "var(--text)" }}>Transcribing your response…</div>
        </div>
      ) : (
        <>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 4, height: 44, marginBottom: 20 }}>
            {Array.from({ length: 19 }).map((_, i) => (
              <span
                key={i}
                style={{
                  width: 4,
                  borderRadius: 2,
                  background: phase === "recording" ? "var(--violet)" : "var(--border)",
                  height: phase === "recording" ? `${20 + Math.abs(Math.sin((i + seconds) * 0.9)) * 24}px` : "8px",
                  transition: "height .18s ease, background .2s",
                }}
              />
            ))}
          </div>
          <button
            onClick={phase === "recording" ? onStop : onStart}
            style={{
              width: 72,
              height: 72,
              borderRadius: "50%",
              border: 0,
              cursor: "pointer",
              display: "grid",
              placeItems: "center",
              margin: "0 auto",
              background: phase === "recording" ? "var(--rose)" : "var(--violet)",
              color: "#fff",
              boxShadow: phase === "recording" ? "0 0 0 8px var(--rose-dim)" : "0 0 0 8px var(--violet-dim)",
              transition: "all .2s",
            }}
          >
            <Icon name={phase === "recording" ? "x" : "speaking"} size={28} />
          </button>
          <div style={{ marginTop: 16, fontSize: 14, color: phase === "recording" ? "var(--rose)" : "var(--text3)", fontVariantNumeric: "tabular-nums" }}>
            {phase === "recording" ? `Recording · ${fmt(seconds)}` : "Tap to start recording"}
          </div>
        </>
      )}
    </div>
  );
}

export default function SpeakingView() {
  const [topic, setTopic] = useState("");
  const [level, setLevel] = useState("B2");
  const [phase, setPhase] = useState<Phase>("idle");
  const [seconds, setSeconds] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [feedback, setFeedback] = useState<WritingFeedback | null>(null);
  const [added, setAdded] = useState<Record<number, boolean>>({});
  const [dismissed, setDismissed] = useState<Record<number, boolean>>({});

  const stage = !topic ? "topic" : !feedback ? "record" : "feedback";
  const current = ["topic", "record", "feedback", "cards"].indexOf(stage);

  useEffect(() => {
    if (phase !== "recording") return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);

  function start() {
    setSeconds(0);
    setTranscript("");
    setFeedback(null);
    setPhase("recording");
  }

  async function stop() {
    setPhase("transcribing");
    await new Promise((r) => setTimeout(r, 1400));
    setTranscript(TRANSCRIPT);
    const fb = await checkWriting(topic, TRANSCRIPT, level);
    setFeedback(fb);
    setAdded({});
    setDismissed({});
    setPhase("idle");
    setTimeout(() => {
      const el = document.getElementById("sp-feedback");
      if (el) window.scrollTo({ top: el.offsetTop - 20, behavior: "smooth" });
    }, 60);
  }

  return (
    <main style={{ margin: "0 auto", width: "100%", maxWidth: 920, padding: "40px 48px 132px" }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--text3)", marginBottom: 6 }}>Speaking</div>
      <h1 style={{ fontFamily: "var(--font-serif)", fontSize: 36, color: "var(--text)", marginBottom: 24 }}>
        Speak, listen back, <em style={{ fontStyle: "italic", color: "var(--rose)" }}>improve.</em>
      </h1>

      <Stepper steps={STEPS} current={current} />

      <div style={LABEL}>Step 1 — Choose a topic</div>
      <Dropdown topic={topic} setTopic={setTopic} />

      {topic && (
        <div style={{ marginTop: 24 }}>
          <div style={LABEL}>Step 2 — Record your answer</div>
          <div style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "18px 22px", borderRadius: "var(--radius-lg)", border: ".5px solid var(--border2)", background: "var(--bg2)", marginBottom: 16 }}>
            <Icon name="speaking" size={18} style={{ color: "var(--violet)", marginTop: 2, flexShrink: 0 }} />
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 18, color: "var(--text)", lineHeight: 1.4 }}>{topic}</div>
            <div style={{ marginLeft: "auto", display: "flex", gap: 4, flexShrink: 0 }}>
              {LEVELS.map((l) => (
                <button
                  key={l}
                  onClick={() => setLevel(l)}
                  style={{ fontSize: 11.5, fontWeight: 600, padding: "4px 8px", borderRadius: "var(--radius-sm)", cursor: "pointer", fontFamily: "var(--font-sans)", border: ".5px solid " + (level === l ? "var(--violet-border)" : "transparent"), background: level === l ? "var(--violet-dim)" : "transparent", color: level === l ? "var(--violet)" : "var(--text3)" }}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
          <Recorder phase={phase} seconds={seconds} onStart={start} onStop={stop} />
        </div>
      )}

      {feedback && (
        <div id="sp-feedback" style={{ marginTop: 36 }}>
          <div style={LABEL}>Step 3 — AI feedback</div>

          <div style={{ background: "var(--bg2)", border: ".5px solid var(--border)", borderRadius: "var(--radius-xl)", padding: "18px 22px", marginBottom: 18, boxShadow: "var(--shadow-sm)" }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--text3)", marginBottom: 8 }}>Your transcript</div>
            <p style={{ fontFamily: "var(--font-serif)", fontSize: 16, color: "var(--text)", lineHeight: 1.7, margin: 0 }}>{transcript}</p>
          </div>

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
