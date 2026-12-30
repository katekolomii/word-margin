"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/skills/Icon";
import { Button } from "@/components/skills/Button";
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
  { key: "write", label: "Write", icon: "writing" },
  { key: "feedback", label: "AI feedback", icon: "grid" },
  { key: "cards", label: "Save cards", icon: "bookmark" },
];


export default function WritingView({ userLevel }: { userLevel: Level }) {
  const topicList = topics.writing[userLevel];
  const [topic, setTopic] = useState("");
  const [text, setText] = useState("");
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState<WritingFeedback | null>(null);
  const [added, setAdded] = useState<Record<number, boolean>>({});
  const [dismissed, setDismissed] = useState<Record<number, boolean>>({});
  const [vocabAdded, setVocabAdded] = useState<Record<number, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const startedAt = useRef<number>(0);
  const completedRef = useRef(false);

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const stage = !topic ? "topic" : !feedback ? "write" : "feedback";
  const current = ["topic", "write", "feedback", "cards"].indexOf(stage);

  async function check() {
    if (!text.trim()) return;
    setError(null);
    setChecking(true);
    const t0 = startedAt.current || Date.now();
    const result = await checkWriting(topic, text, userLevel);
    if (!result.ok) {
      setError(result.error);
      setChecking(false);
      return;
    }
    setFeedback(result.data);
    setAdded({});
    setDismissed({});
    setVocabAdded({});
    setChecking(false);
    const mins = (Date.now() - t0) / 60000;
    recordSession("writing", mins);
    // Reaching feedback records a "writing" completion (crosses off a planned
    // task, or logs an ad-hoc one). Guard so re-checking doesn't double-count.
    if (!completedRef.current) {
      completedRef.current = true;
      void recordSkillCompletion("writing");
    }
    setTimeout(() => {
      const el = document.getElementById("wr-feedback");
      if (el) window.scrollTo({ top: el.offsetTop - 20, behavior: "smooth" });
    }, 60);
  }

  return (
    <main style={{ margin: "0 auto", width: "100%", maxWidth: 1100, padding: "40px 48px 132px" }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--text3)", marginBottom: 6 }}>Writing</div>
      <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 36, color: "var(--text)", marginBottom: 24 }}>
        Write, refine, <em style={{ fontStyle: "italic", color: "var(--rose)" }}>master.</em>
      </h1>

      <Stepper steps={STEPS} current={current} />

      <div style={LABEL}>Step 1 — Choose a topic</div>
      <TopicPicker topic={topic} setTopic={(t) => { setTopic(t); if (!startedAt.current) startedAt.current = Date.now(); }} options={topicList} placeholder="Type your own topic, or pick one below…" />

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
              <span style={{ fontSize: 12, color: "var(--text3)" }}>Level {userLevel}</span>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <span style={{ fontSize: 12, color: "var(--text3)" }}>{words} words</span>
                <Button variant="primary" onClick={check} disabled={checking || !text.trim()}>
                  <Icon name={checking ? "clock" : "check"} size={15} /> {checking ? "Checking…" : "Check my writing"}
                </Button>
              </div>
            </div>
          </div>
          {error && <AiError message={error} onRetry={check} style={{ marginTop: 12 }} />}
        </div>
      )}

      {feedback && (
        <div id="wr-feedback" style={{ marginTop: 36 }}>
          <div style={LABEL}>Step 3 — AI feedback</div>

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
                          tags: ["vocabulary", "writing"],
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
              {/* Header */}
              <div style={{ background: "var(--cobalt-dim, var(--bg2))", padding: "18px 24px", borderBottom: ".5px solid var(--cobalt-border, var(--border))" }}>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase" as const, color: "var(--cobalt, var(--violet))", marginBottom: 6 }}>Flow &amp; coherence</div>
                <p style={{ fontFamily: "var(--font-serif)", fontSize: 17, color: "var(--text)", lineHeight: 1.6, margin: 0 }}>{feedback.flow.big_picture}</p>
              </div>

              <div style={{ background: "var(--bg2)", padding: "20px 24px", display: "flex", flexDirection: "column" as const, gap: 20 }}>

                {/* What works */}
                {feedback.flow.what_works && (
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase" as const, color: "var(--green)", marginBottom: 6 }}>What works</div>
                    <p style={{ fontSize: 13.5, color: "var(--text2)", lineHeight: 1.6, margin: 0 }}>{feedback.flow.what_works}</p>
                  </div>
                )}

                {/* Where you lose me */}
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

                {/* Three prose observations in a grid */}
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
