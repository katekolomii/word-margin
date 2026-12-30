"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/skills/Icon";
import { Button } from "@/components/skills/Button";
import { Stepper, type Step } from "@/components/skills/Stepper";
import { WordCard } from "@/components/skills/WordCard";
import { QuizPanel } from "@/components/skills/Quiz";
import { Tutor } from "@/components/skills/Tutor";
import {
  lookupWord,
  makeQuiz,
  askTutor,
  type QuizQuestion,
  type TutorMessage,
  type WordSelection,
} from "@/lib/skills/ai";
import { normalizePos } from "@/lib/vocab-format";
import { addWord } from "@/app/(app)/_actions/vocab";
import { recordSkillCompletion } from "@/app/(app)/_actions/planner";
import { recordSession } from "@/app/(app)/_actions/progress";
import { LEVELS, type Level } from "@/lib/data/topics";
import { APP_NAME } from "@/lib/brand";

const SAMPLE =
  "The old trees stood like sentinels, their roots threading deep into the earth. Sunlight filtered through the canopy in narrow beams, catching dust motes suspended in the still air. A wistful silence blanketed the forest floor, broken only by the occasional creak of branches overhead.\n\nFor centuries these trees had witnessed the passage of seasons — each ring of growth a quiet record of drought and flood, of austere winters and abundant springs. They asked nothing and gave everything: shelter, oxygen, the slow accumulation of leaf into soil.\n\nTo stand among them was to feel simultaneously ephemeral and rooted — as though the forest absorbed your smallness and returned it to you as belonging.";
const GENRES = [
  { key: "article", label: "Article", icon: "reading" as const },
  { key: "short", label: "Short story", icon: "bookmark" as const },
  { key: "academic", label: "Academic", icon: "layers" as const },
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
  { key: "paste", label: "Paste text", icon: "info" },
  { key: "read", label: "Read & explore", icon: "grid" },
  { key: "quiz", label: "Comprehension quiz", icon: "grid" },
  { key: "tutor", label: "Tutor chat", icon: "listening" },
];

function PasteCard({
  draft,
  setDraft,
  genre,
  setGenre,
  level,
  setLevel,
  onGenerate,
  generating,
}: {
  draft: string;
  setDraft: (s: string) => void;
  genre: string | null;
  setGenre: (s: string | null) => void;
  level: Level;
  setLevel: (l: Level) => void;
  onGenerate: () => void;
  generating: boolean;
}) {
  const words = draft.trim() ? draft.trim().split(/\s+/).length : 0;
  return (
    <div>
      <div style={LABEL}>Step 1 — Paste your text</div>
      <div style={{ background: "var(--bg2)", border: ".5px solid var(--border)", borderRadius: "var(--radius-xl)", padding: "22px 24px", boxShadow: "var(--shadow-sm)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, marginBottom: 16, flexWrap: "wrap" }}>
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 21, color: "var(--text)" }}>What would you like to read today?</h2>
          <div style={{ display: "flex", gap: 6 }}>
            {LEVELS.map((l) => (
              <button
                key={l}
                onClick={() => setLevel(l)}
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  padding: "4px 10px",
                  borderRadius: "var(--radius-full)",
                  border: ".5px solid " + (level === l ? "var(--violet-border)" : "var(--border2)"),
                  background: level === l ? "var(--violet-dim)" : "transparent",
                  color: level === l ? "var(--violet)" : "var(--text3)",
                  cursor: "pointer",
                  fontFamily: "var(--font-sans)",
                }}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        <div style={{ background: "var(--bg)", border: ".5px solid var(--border2)", borderRadius: "var(--radius-lg)", marginBottom: 16 }}>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={5000}
            placeholder={`Paste any article, essay, short story, or paragraph here. ${APP_NAME} will generate a CEFR-calibrated comprehension quiz and let you explore vocabulary as you read…`}
            style={{ width: "100%", minHeight: 96, border: 0, outline: 0, resize: "vertical", padding: "16px 18px", boxSizing: "border-box", fontFamily: "var(--font-sans)", fontSize: 14, lineHeight: 1.6, color: "var(--text)", background: "transparent" }}
          />
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: 8 }}>
            {GENRES.map((g) => {
              const on = genre === g.key;
              return (
                <button
                  key={g.key}
                  onClick={() => setGenre(on ? null : g.key)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 12,
                    padding: "6px 12px",
                    borderRadius: "var(--radius-full)",
                    cursor: "pointer",
                    fontFamily: "var(--font-sans)",
                    border: ".5px solid " + (on ? "var(--violet-border)" : "var(--border)"),
                    background: on ? "var(--violet-dim)" : "transparent",
                    color: on ? "var(--violet)" : "var(--text2)",
                  }}
                >
                  <Icon name={g.icon} size={13} /> {g.label}
                </button>
              );
            })}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span style={{ fontSize: 12, color: "var(--text3)" }}>{words} / 5000</span>
            <Button variant="primary" onClick={onGenerate} disabled={generating}>
              <Icon name={generating ? "clock" : "flame"} size={15} /> {generating ? "Generating…" : "Generate quiz"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

const NOTABLE = /^(sentinels?|wistful|austere|ephemeral|rooted|canopy|accumulation|abundant|threading|suspended)$/i;

function Passage({
  text,
  level,
  genre,
  onWord,
  sel,
  saved,
  onSave,
  onRetryWord,
}: {
  text: string;
  level: string;
  genre: string | null;
  onWord: (tok: string) => void;
  sel: WordSelection | null;
  saved: string[];
  onSave: (w: string) => void;
  onRetryWord: () => void;
}) {
  const paras = text.split(/\n\n/).map((para, pi) => (
    <p key={pi} style={{ fontFamily: "var(--font-serif)", fontSize: 17, lineHeight: 1.85, color: "var(--text)", margin: pi ? "16px 0 0" : 0 }}>
      {para.split(/(\s+)/).map((tok, i) => {
        if (!/[A-Za-z]/.test(tok)) return <span key={i}>{tok}</span>;
        const clean = tok.replace(/[^A-Za-z'-]/g, "");
        const isSaved = saved.some((w) => w.toLowerCase() === clean.toLowerCase());
        const isSel = sel && sel.word.toLowerCase() === clean.toLowerCase();
        const notable = NOTABLE.test(clean);
        return (
          <span
            key={i}
            onClick={(e) => {
              e.stopPropagation();
              onWord(tok);
            }}
            style={{
              cursor: "pointer",
              borderRadius: 3,
              padding: "0 1px",
              fontStyle: notable ? "italic" : "normal",
              color: isSel ? "var(--violet)" : isSaved ? "var(--green)" : "inherit",
              background: isSel ? "var(--violet-dim)" : "transparent",
              boxShadow:
                notable || isSaved
                  ? "inset 0 -1.5px 0 " + (isSaved ? "var(--green-border)" : "var(--violet-border)")
                  : "none",
            }}
            onMouseEnter={(e) => {
              if (!isSel) e.currentTarget.style.background = "var(--bg)";
            }}
            onMouseLeave={(e) => {
              if (!isSel) e.currentTarget.style.background = "transparent";
            }}
          >
            {tok}
          </span>
        );
      })}
    </p>
  ));

  return (
    <div>
      <div style={LABEL}>Step 2 — Passage</div>
      <div style={{ background: "var(--bg2)", border: ".5px solid var(--border)", borderRadius: "var(--radius-xl)", padding: "22px 24px", boxShadow: "var(--shadow-sm)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <span style={{ fontSize: 12, color: "var(--text3)" }}>Pasted text · {text.trim().split(/\s+/).length} words</span>
          <span style={{ fontSize: 11, fontWeight: 600, color: "var(--violet)", background: "var(--violet-dim)", borderRadius: "var(--radius-full)", padding: "3px 10px" }}>
            {level} · {genre ? GENRES.find((g) => g.key === genre)!.label : "Literary prose"}
          </span>
        </div>
        {paras}

        {sel && <WordCard sel={sel} saved={saved} onSave={onSave} onRetry={onRetryWord} />}

        {saved.length > 0 && (
          <div style={{ marginTop: 20 }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--text3)", marginBottom: 10 }}>Saved from this passage</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {saved.map((w) => (
                <span key={w} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12.5, color: "var(--green)", background: "var(--green-dim)", border: ".5px solid var(--green-border)", borderRadius: "var(--radius-full)", padding: "4px 11px" }}>
                  <Icon name="check" size={11} /> {w}
                </span>
              ))}
              <span style={{ fontSize: 12.5, color: "var(--text3)", padding: "4px 4px" }}>save more words →</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ReadingView({ userLevel }: { userLevel: Level }) {
  const [draft, setDraft] = useState("");
  const [level, setLevel] = useState<Level>(userLevel);
  const [genre, setGenre] = useState<string | null>(null);
  const [session, setSession] = useState<{ text: string } | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [openQ, setOpenQ] = useState(0);
  const [sel, setSel] = useState<WordSelection | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [thinking, setThinking] = useState(false);
  const [tutorError, setTutorError] = useState<string | null>(null);
  const quizStartedAt = useRef<number>(0);
  const sessionRecorded = useRef(false);

  const total = questions.length || 5;
  const answeredAll = Object.keys(answers).length >= total && total > 0;

  useEffect(() => {
    if (answeredAll && quizStartedAt.current && !sessionRecorded.current) {
      sessionRecorded.current = true;
      const mins = (Date.now() - quizStartedAt.current) / 60000;
      recordSession("reading", mins);
    }
  }, [answeredAll]);
  const score = Object.entries(answers).filter(
    ([qi, oi]) => questions[Number(qi)] && questions[Number(qi)].correct === oi,
  ).length;
  const tutorIntro: TutorMessage = {
    role: "tutor",
    text: `Great work on the quiz! You scored ${score}/${total} at ${level} level. Ask me anything about the passage — vocabulary, structure, or the author's choices.`,
  };
  const tutorMessages =
    messages.length > 0 ? messages : answeredAll ? [tutorIntro] : [];
  const stage = !session
    ? "paste"
    : answeredAll
      ? "tutor"
      : Object.keys(answers).length
        ? "quiz"
        : "read";
  const current = ["paste", "read", "quiz", "tutor"].indexOf(stage);

  // When the learner reaches the tutor (feedback) stage, auto-cross-off a
  // planned "reading" task for this week, if one was scheduled.
  const autoCompletedRef = useRef(false);
  useEffect(() => {
    if (stage === "tutor" && !autoCompletedRef.current) {
      autoCompletedRef.current = true;
      void recordSkillCompletion("reading");
    }
  }, [stage]);

  async function generate() {
    const pasted = draft.trim();
    // Empty box → study the built-in sample. Otherwise require enough real text
    // to comprehend before spending an AI call.
    if (pasted && pasted.split(/\s+/).length < 12) {
      setError("Please paste a longer passage — at least a couple of sentences.");
      return;
    }
    const text = (pasted || SAMPLE).trim();
    setError(null);
    setGenerating(true);
    const result = await makeQuiz(text, level);
    setGenerating(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSession({ text });
    setQuestions(result.questions);
    setAnswers({});
    setOpenQ(0);
    setSel(null);
    setSaved([]);
    setMessages([]);
    setTutorError(null);
    quizStartedAt.current = Date.now();
    sessionRecorded.current = false;
    setTimeout(() => {
      const el = document.getElementById("ls-session");
      if (el) window.scrollTo({ top: el.offsetTop - 20, behavior: "smooth" });
    }, 60);
  }

  async function onWord(rawTok: string) {
    if (!session) return;
    const word = rawTok.replace(/[^A-Za-z'-]/g, "");
    if (!word) return;
    const sentence =
      session.text.split(/(?<=[.!?])\s+/).find((s) => s.includes(rawTok.trim())) || session.text;
    await lookUp(word, sentence);
  }

  async function lookUp(word: string, sentence: string) {
    setSel({ word, sentence, loading: true, data: null });
    const res = await lookupWord(word, sentence);
    setSel((s) =>
      s && s.loading && s.word === word && s.sentence === sentence
        ? { ...s, loading: false, ...(res.ok ? { data: res.data } : { error: res.error }) }
        : s,
    );
  }

  function saveWord(w: string) {
    if (sel?.word !== w || !sel.data) return;
    setSaved((arr) => (arr.some((x) => x.toLowerCase() === w.toLowerCase()) ? arr : [...arr, w]));
    void addWord({
      word: w,
      pos: normalizePos(sel.data.pos),
      definition: sel.data.definition,
      status: "new",
    });
  }

  function answer(qi: number, oi: number) {
    setAnswers((a) => ({ ...a, [qi]: oi }));
  }

  async function sendTutor(text: string) {
    if (!session) return;
    const base = messages.length > 0 ? messages : answeredAll ? [tutorIntro] : [];
    const next: TutorMessage[] = [...base, { role: "user", text }];
    setMessages(next);
    await requestTutor(next, text);
  }

  async function requestTutor(history: TutorMessage[], question: string) {
    if (!session) return;
    setTutorError(null);
    setThinking(true);
    const reply = await askTutor(session.text, history, question, level);
    setThinking(false);
    if (!reply.ok) {
      setTutorError(reply.error);
      return;
    }
    // Skip the reply if a new session replaced this conversation meanwhile.
    setMessages((m) => (m === history ? [...m, { role: "tutor", text: reply.data }] : m));
  }

  function retryTutor() {
    const last = messages.at(-1);
    if (last?.role === "user") void requestTutor(messages, last.text);
  }

  return (
    <main
      style={{ margin: "0 auto", width: "100%", maxWidth: 1100, padding: "40px 48px 132px" }}
      onClick={() => setSel(null)}
    >
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--text3)", marginBottom: 6 }}>Reading</div>
      <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 36, color: "var(--text)", marginBottom: 24 }}>
        Read, understand, <em style={{ fontStyle: "italic", color: "var(--rose)" }}>explore.</em>
      </h1>

      <Stepper steps={STEPS} current={current} />

      <div onClick={(e) => e.stopPropagation()}>
        <PasteCard
          draft={draft}
          setDraft={setDraft}
          genre={genre}
          setGenre={setGenre}
          level={level}
          setLevel={setLevel}
          onGenerate={generate}
          generating={generating}
        />
      </div>

      {error && (
        <div
          role="alert"
          style={{ display: "flex", alignItems: "flex-start", gap: 10, marginTop: 16, padding: "12px 16px", borderRadius: "var(--radius-lg)", border: ".5px solid var(--rose-border)", background: "var(--rose-dim)", color: "var(--rose)", fontSize: 13.5, lineHeight: 1.5 }}
        >
          <Icon name="x" size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{error}</span>
        </div>
      )}

      {session && (
        <div id="ls-session" style={{ marginTop: 40 }}>
          <div style={{ textAlign: "center", fontSize: 11, fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--text3)", marginBottom: 24 }}>
            Reading session in progress
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr 1fr", gap: 22, alignItems: "start" }}>
            <div onClick={(e) => e.stopPropagation()}>
              <Passage text={session.text} level={level} genre={genre} onWord={onWord} sel={sel} saved={saved} onSave={saveWord} onRetryWord={() => sel && void lookUp(sel.word, sel.sentence)} />
            </div>
            <QuizPanel questions={questions} answers={answers} onAnswer={answer} open={openQ} setOpen={setOpenQ} />
            <Tutor unlocked={answeredAll} messages={tutorMessages} onSend={sendTutor} thinking={thinking} error={messages.at(-1)?.role === "user" ? tutorError : null} onRetry={retryTutor} total={total} />
          </div>
        </div>
      )}
    </main>
  );
}
