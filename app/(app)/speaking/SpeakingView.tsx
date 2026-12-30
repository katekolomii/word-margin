"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/skills/Icon";
import { Stepper, type Step } from "@/components/skills/Stepper";
import { AiError } from "@/components/skills/AiError";
import { ScoreRing, FlipCard } from "@/components/skills/Feedback";
import { checkWriting, type WritingFeedback, type VocabNote, type FlowIssue } from "@/lib/skills/ai";
import { topics, type Level } from "@/lib/data/topics";
import { TopicPicker } from "@/components/skills/TopicPicker";
import { recordSession } from "@/app/(app)/_actions/progress";
import { recordSkillCompletion } from "@/app/(app)/_actions/planner";
import { addWord } from "@/app/(app)/_actions/vocab";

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

type Phase = "idle" | "recording" | "transcribing" | "checking";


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
      {phase === "transcribing" || phase === "checking" ? (
        <div>
          <span className="ls-spin" style={{ width: 30, height: 30, border: "3px solid var(--border)", borderTopColor: "var(--violet)", borderRadius: "50%", display: "inline-block", marginBottom: 14 }} />
          <div style={{ fontFamily: "var(--font-serif)", fontSize: 18, color: "var(--text)" }}>{phase === "checking" ? "Getting your feedback…" : "Transcribing your response…"}</div>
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

function TranscriptCard({ text }: { text: string }) {
  return (
    <div style={{ background: "var(--bg2)", border: ".5px solid var(--border)", borderRadius: "var(--radius-xl)", padding: "18px 22px", marginBottom: 18, boxShadow: "var(--shadow-sm)" }}>
      <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--text3)", marginBottom: 8 }}>Your transcript</div>
      <p style={{ fontFamily: "var(--font-serif)", fontSize: 16, color: "var(--text)", lineHeight: 1.7, margin: 0 }}>{text}</p>
    </div>
  );
}

export default function SpeakingView({ userLevel }: { userLevel: Level }) {
  const topicList = topics.speaking[userLevel];
  const [topic, setTopic] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [seconds, setSeconds] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [feedback, setFeedback] = useState<WritingFeedback | null>(null);
  const [added, setAdded] = useState<Record<number, boolean>>({});
  const [dismissed, setDismissed] = useState<Record<number, boolean>>({});
  const [vocabAdded, setVocabAdded] = useState<Record<number, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const startedAt = useRef<number>(0);
  // The topic and practice time behind the current transcript, for feedback retries.
  const answerRef = useRef({ topic: "", mins: 0 });
  const completedRef = useRef(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const stage = !topic ? "topic" : !feedback ? "record" : "feedback";
  const current = ["topic", "record", "feedback", "cards"].indexOf(stage);

  useEffect(() => {
    if (phase !== "recording") return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);

  // Release the mic stream if the component unmounts mid-recording.
  useEffect(() => {
    return () => streamRef.current?.getTracks().forEach((t) => t.stop());
  }, []);

  async function start() {
    setError(null);
    setFeedbackError(null);
    setSeconds(0);
    setTranscript("");
    setFeedback(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstart = () => {
        startedAt.current = Date.now();
      };
      recorder.onstop = () => void finish();
      recorderRef.current = recorder;
      recorder.start();
      setPhase("recording");
    } catch {
      setError("Microphone access was blocked. Allow it and try again.");
      setPhase("idle");
    }
  }

  function stop() {
    const recorder = recorderRef.current;
    if (!recorder) return;
    setPhase("transcribing");
    recorder.stop(); // fires onstop → finish()
  }

  async function finish() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    const blob = new Blob(chunksRef.current, {
      type: recorderRef.current?.mimeType || "audio/webm",
    });
    chunksRef.current = [];

    try {
      const form = new FormData();
      form.append("file", blob, "answer.webm");
      const res = await fetch("/api/speaking/transcribe", {
        method: "POST",
        body: form,
      });
      const data = await res.json().catch(() => null);
      const text = String(data?.text ?? "").trim();
      if (!res.ok || !text) {
        setError(
          data?.error ??
            (res.status === 413
              ? "That recording is too long. Please record a shorter answer."
              : "Couldn't hear that clearly — please record again and speak up."),
        );
        setPhase("idle");
        return;
      }

      setTranscript(text);
      const t0 = startedAt.current || Date.now();
      answerRef.current = { topic, mins: (Date.now() - t0) / 60000 };
      await getFeedback(text);
    } catch {
      setError("Couldn't transcribe your recording. Please try again.");
      setPhase("idle");
    }
  }

  async function getFeedback(text: string) {
    setFeedbackError(null);
    setPhase("checking");
    const result = await checkWriting(answerRef.current.topic, text, userLevel);
    setPhase("idle");
    if (!result.ok) {
      setFeedbackError(result.error);
      return;
    }
    setFeedback(result.data);
    setAdded({});
    setDismissed({});
    setVocabAdded({});
    recordSession("speaking", answerRef.current.mins);
    // Reaching feedback records a "speaking" completion (crosses off a planned
    // task, or logs an ad-hoc one). Guard so re-recording doesn't double-count.
    if (!completedRef.current) {
      completedRef.current = true;
      void recordSkillCompletion("speaking");
    }
    setTimeout(() => {
      const el = document.getElementById("sp-feedback");
      if (el) window.scrollTo({ top: el.offsetTop - 20, behavior: "smooth" });
    }, 60);
  }

  return (
    <main style={{ margin: "0 auto", width: "100%", maxWidth: 1100, padding: "40px 48px 132px" }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--text3)", marginBottom: 6 }}>Speaking</div>
      <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 36, color: "var(--text)", marginBottom: 24 }}>
        Speak, listen back, <em style={{ fontStyle: "italic", color: "var(--rose)" }}>improve.</em>
      </h1>

      <Stepper steps={STEPS} current={current} />

      <div style={LABEL}>Step 1 — Choose a topic</div>
      <TopicPicker topic={topic} setTopic={setTopic} options={topicList} placeholder="Type your own topic, or pick one below…" />

      {topic && (
        <div style={{ marginTop: 24 }}>
          <div style={LABEL}>Step 2 — Record your answer</div>
          <div style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "18px 22px", borderRadius: "var(--radius-lg)", border: ".5px solid var(--border2)", background: "var(--bg2)", marginBottom: 16 }}>
            <Icon name="speaking" size={18} style={{ color: "var(--violet)", marginTop: 2, flexShrink: 0 }} />
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 18, color: "var(--text)", lineHeight: 1.4 }}>{topic}</div>
            <span style={{ marginLeft: "auto", flexShrink: 0, fontSize: 11.5, fontWeight: 600, color: "var(--text3)" }}>Level {userLevel}</span>
          </div>
          <Recorder phase={phase} seconds={seconds} onStart={start} onStop={stop} />
          {!transcript && phase === "idle" && (
            <p style={{ marginTop: 10, fontSize: 12, color: "var(--text3)", textAlign: "center" }}>
              Your browser will ask for microphone permission — allow it when prompted.
            </p>
          )}
          {error && (
            <div style={{ marginTop: 12, borderRadius: "var(--radius-md)", border: ".5px solid var(--rose-line)", background: "var(--rose-dim)", padding: "10px 14px", fontSize: 12.5, color: "var(--rose)" }}>
              {error}
            </div>
          )}
        </div>
      )}

      {transcript && !feedback && (
        <div style={{ marginTop: 24 }}>
          {feedbackError && (
            <AiError message={feedbackError} onRetry={() => void getFeedback(transcript)} style={{ marginBottom: 12 }} />
          )}
          <TranscriptCard text={transcript} />
        </div>
      )}

      {feedback && (
        <div id="sp-feedback" style={{ marginTop: 36 }}>
          <div style={LABEL}>Step 3 — AI feedback</div>

          <TranscriptCard text={transcript} />

          {/* Score + message */}
          <div style={{ display: "flex", gap: 18, alignItems: "center", background: "var(--bg2)", border: ".5px solid var(--border)", borderRadius: "var(--radius-xl)", padding: "20px 24px", marginBottom: 24, boxShadow: "var(--shadow-sm)" }}>
            <ScoreRing score={feedback.score} />
            <div>
              <div style={{ fontFamily: "var(--font-serif)", fontSize: 19, color: "var(--text)", marginBottom: 4 }}>Overall score</div>
              <p style={{ fontSize: 13.5, color: "var(--text2)", lineHeight: 1.6, margin: 0 }}>{feedback.message}</p>
            </div>
          </div>

          {/* What you nailed */}
          {feedback.what_you_nailed?.length > 0 && (
            <div style={{ background: "var(--green-dim)", border: ".5px solid var(--green-border)", borderRadius: "var(--radius-xl)", padding: "16px 20px", marginBottom: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase" as const, color: "var(--green)", marginBottom: 10 }}>What you nailed</div>
              <ul style={{ margin: 0, padding: "0 0 0 18px", display: "flex", flexDirection: "column" as const, gap: 4 }}>
                {feedback.what_you_nailed.map((s, i) => (
                  <li key={i} style={{ fontSize: 13.5, color: "var(--text2)", lineHeight: 1.5 }}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Grammar correction cards */}
          {feedback.grammar?.length > 0 && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 14 }}>
                <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 20, color: "var(--text)" }}>Grammar corrections</h2>
                <span style={{ fontSize: 12, color: "var(--text3)" }}>Flip a card, then add it to your review deck or dismiss</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 16, marginBottom: 24 }}>
                {feedback.grammar.map((c, i) => (
                  <FlipCard
                    key={`g${i}`}
                    card={c}
                    added={!!added[i]}
                    dismissed={!!dismissed[i]}
                    onAdd={() => {
                      void addWord({ word: c.correction, pos: "phrase", definition: c.why, status: "new", tags: ["grammar"] });
                      setAdded((a) => ({ ...a, [i]: true }));
                    }}
                    onDismiss={() => setDismissed((d) => ({ ...d, [i]: true }))}
                  />
                ))}
              </div>
            </>
          )}

          {/* Vocabulary notes */}
          {feedback.vocabulary?.length > 0 && (
            <div style={{ marginBottom: 28 }}>
              <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 20, color: "var(--text)", marginBottom: 14 }}>Vocabulary</h2>
              <div style={{ display: "flex", flexDirection: "column" as const, gap: 10 }}>
                {feedback.vocabulary.map((v: VocabNote, i: number) => (
                  <div key={i} style={{ background: "var(--bg2)", border: ".5px solid var(--border)", borderRadius: "var(--radius-lg)", padding: "14px 18px" }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap" as const, marginBottom: 6 }}>
                      <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--rose)", textDecoration: "line-through" }}>{v.word_or_phrase}</span>
                      <span style={{ fontSize: 12, color: "var(--text3)" }}>→</span>
                      <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--violet)" }}>{v.try_instead}</span>
                    </div>
                    <p style={{ fontSize: 13, color: "var(--text3)", margin: "0 0 4px", lineHeight: 1.5 }}>{v.feedback}</p>
                    <p style={{ fontSize: 13, color: "var(--text2)", margin: 0, lineHeight: 1.5 }}>{v.why}</p>
                    <button
                      type="button"
                      disabled={!!vocabAdded[i]}
                      onClick={async () => {
                        setVocabAdded((a) => ({ ...a, [i]: true }));
                        const res = await addWord({
                          word: v.try_instead,
                          pos: "phrase",
                          definition: `Instead of “${v.word_or_phrase}” — ${v.why}`,
                          status: "new",
                          tags: ["vocabulary", "speaking"],
                        });
                        if (!res.ok) setVocabAdded((a) => ({ ...a, [i]: false }));
                      }}
                      style={{ marginTop: 10, display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 600, padding: "6px 12px", borderRadius: "var(--radius-md)", border: ".5px solid var(--violet-border)", background: vocabAdded[i] ? "var(--violet-dim)" : "var(--bg2)", color: "var(--violet)", cursor: vocabAdded[i] ? "default" : "pointer" }}
                    >
                      {vocabAdded[i] ? "✓ Added to deck" : "+ Add to deck"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Flow & coherence — featured section */}
          {feedback.flow && (
            <div style={{ borderRadius: "var(--radius-xl)", border: ".5px solid var(--cobalt-border, var(--border))", overflow: "hidden", marginBottom: 8 }}>
              <div style={{ background: "var(--cobalt-dim, var(--bg2))", padding: "18px 24px", borderBottom: ".5px solid var(--cobalt-border, var(--border))" }}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase" as const, color: "var(--cobalt, var(--violet))", marginBottom: 6 }}>Flow &amp; coherence</div>
                <p style={{ fontFamily: "var(--font-serif)", fontSize: 17, color: "var(--text)", lineHeight: 1.6, margin: 0 }}>{feedback.flow.big_picture}</p>
              </div>
              <div style={{ background: "var(--bg2)", padding: "20px 24px", display: "flex", flexDirection: "column" as const, gap: 20 }}>
                {feedback.flow.what_works && (
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase" as const, color: "var(--green)", marginBottom: 6 }}>What works</div>
                    <p style={{ fontSize: 13.5, color: "var(--text2)", lineHeight: 1.6, margin: 0 }}>{feedback.flow.what_works}</p>
                  </div>
                )}
                {feedback.flow.where_you_lose_me?.length > 0 && (
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase" as const, color: "var(--rose)", marginBottom: 10 }}>Where you lose me</div>
                    <div style={{ display: "flex", flexDirection: "column" as const, gap: 10 }}>
                      {feedback.flow.where_you_lose_me.map((item: FlowIssue, i: number) => (
                        <div key={i} style={{ background: "var(--bg)", border: ".5px solid var(--border2)", borderRadius: "var(--radius-lg)", padding: "14px 16px" }}>
                          <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text3)", marginBottom: 6 }}>{item.location}</div>
                          <p style={{ fontSize: 13.5, color: "var(--text)", margin: "0 0 8px", lineHeight: 1.5 }}>{item.problem}</p>
                          <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                            <Icon name="chevronRight" size={13} style={{ color: "var(--violet)", marginTop: 2, flexShrink: 0 }} />
                            <p style={{ fontSize: 13, color: "var(--violet)", margin: 0, lineHeight: 1.5 }}>{item.how_to_fix}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
                  {[
                    { label: "Transitions", text: feedback.flow.transitions },
                    { label: "Paragraphs", text: feedback.flow.paragraph_level },
                    { label: "Reader experience", text: feedback.flow.reader_experience },
                  ].filter(r => r.text).map((row, i) => (
                    <div key={i} style={{ background: "var(--bg)", border: ".5px solid var(--border2)", borderRadius: "var(--radius-lg)", padding: "14px 16px" }}>
                      <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase" as const, color: "var(--text3)", marginBottom: 6 }}>{row.label}</div>
                      <p style={{ fontSize: 13, color: "var(--text2)", margin: 0, lineHeight: 1.6 }}>{row.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
