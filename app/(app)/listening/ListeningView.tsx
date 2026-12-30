"use client";

import { useEffect, useRef, useState } from "react";
import { recordSession } from "@/app/(app)/_actions/progress";
import { recordSkillCompletion } from "@/app/(app)/_actions/planner";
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
import { LEVELS, type Level } from "@/lib/data/topics";

// --- YouTube IFrame Player ---------------------------------------------------
// Real audio for the Listening screen. We can't pull the raw stream, so we embed
// YouTube's player and drive our transcript UI from its clock. The player is kept
// visible (compact) — hiding it violates YouTube's ToS and gets throttled.

type YTPlayer = {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  destroy: () => void;
};
type YTNamespace = {
  Player: new (el: HTMLElement, opts: Record<string, unknown>) => YTPlayer;
  PlayerState: { PLAYING: number; PAUSED: number; ENDED: number };
};
type YTWindow = Window & {
  YT?: YTNamespace;
  onYouTubeIframeAPIReady?: () => void;
};

type YTHandlers = {
  onTime: (t: number) => void;
  onPlayingChange: (playing: boolean) => void;
  onError: () => void;
};

function useYouTube(videoId: string | null, handlers: YTHandlers) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  // Keep the latest callbacks without re-running the create/poll effects.
  const cbRef = useRef(handlers);
  useEffect(() => {
    cbRef.current = handlers;
  });

  // Load the IFrame API script once per page.
  useEffect(() => {
    const w = window as YTWindow;
    if (w.YT?.Player || document.getElementById("yt-iframe-api")) return;
    const tag = document.createElement("script");
    tag.id = "yt-iframe-api";
    tag.src = "https://www.youtube.com/iframe_api";
    document.body.appendChild(tag);
  }, []);

  // Build (and tear down) the player whenever the video changes.
  useEffect(() => {
    const host = hostRef.current;
    if (!videoId || !host) return;
    let cancelled = false;

    const build = () => {
      const w = window as YTWindow;
      if (!w.YT?.Player) {
        // API not ready yet — chain onto its ready hook.
        const prev = w.onYouTubeIframeAPIReady;
        w.onYouTubeIframeAPIReady = () => {
          prev?.();
          build();
        };
        return;
      }
      if (cancelled) return;
      const mount = document.createElement("div");
      host.innerHTML = "";
      host.appendChild(mount);
      playerRef.current = new w.YT.Player(mount, {
        videoId,
        width: "100%",
        height: "100%",
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
        events: {
          onStateChange: (e: { data: number }) => {
            const S = (window as YTWindow).YT!.PlayerState;
            if (e.data === S.PLAYING) cbRef.current.onPlayingChange(true);
            else if (e.data === S.PAUSED || e.data === S.ENDED)
              cbRef.current.onPlayingChange(false);
          },
          onError: () => cbRef.current.onError(),
        },
      });
    };
    build();

    return () => {
      cancelled = true;
      try {
        playerRef.current?.destroy();
      } catch {
        /* player may already be gone */
      }
      playerRef.current = null;
    };
  }, [videoId]);

  // Poll the player clock to drive the transcript highlight + progress bar.
  useEffect(() => {
    if (!videoId) return;
    const id = setInterval(() => {
      const t = playerRef.current?.getCurrentTime?.();
      if (typeof t === "number" && !Number.isNaN(t)) cbRef.current.onTime(t);
    }, 250);
    return () => clearInterval(id);
  }, [videoId]);

  return {
    hostRef,
    play: () => playerRef.current?.playVideo(),
    pause: () => playerRef.current?.pauseVideo(),
    seek: (t: number) => playerRef.current?.seekTo(t, true),
  };
}

const SOURCES = [
  { key: "podcast", label: "Podcast", icon: "listening" as const },
  { key: "news", label: "News", icon: "reading" as const },
  { key: "talk", label: "Conversation", icon: "speaking" as const },
];

type Line = { t: number; s: string };

const SAMPLE_LINES: Line[] = [
  { t: 0, s: "Have you ever stood in a forest that felt older than memory itself?" },
  { t: 6, s: "The tallest trees here began as seedlings centuries ago," },
  { t: 11, s: "long before the roads, the towns, the names we gave these hills." },
  { t: 17, s: "Each ring inside their trunks is a quiet record —" },
  { t: 22, s: "a year of drought, a season of abundant rain, a winter so austere" },
  { t: 28, s: "that growth almost stopped entirely." },
  { t: 32, s: "Scientists call these forests ecosystems," },
  { t: 36, s: "but to walk among them is to feel something more intimate." },
  { t: 42, s: "The canopy filters the light into long, suspended beams." },
  { t: 48, s: "Sound softens. Time seems to slow." },
  { t: 53, s: "And standing there, you feel simultaneously ephemeral and rooted —" },
  { t: 60, s: "small against their scale, yet somehow held by it." },
  { t: 66, s: "That is the quiet power of old forests:" },
  { t: 70, s: "they ask for nothing, and they give almost everything." },
];
const SAMPLE_DUR = 78;
const SAMPLE_TITLE = "The Quiet Power of Old Forests";
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const LABEL = {
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: ".12em",
  textTransform: "uppercase" as const,
  color: "var(--text3)",
  marginBottom: 12,
};

const STEPS: Step[] = [
  { key: "add", label: "Add audio", icon: "listening" },
  { key: "listen", label: "Listen & follow", icon: "grid" },
  { key: "quiz", label: "Comprehension quiz", icon: "grid" },
  { key: "tutor", label: "Tutor chat", icon: "speaking" },
];

function AddCard({
  url,
  setUrl,
  level,
  setLevel,
  source,
  setSource,
  onGenerate,
  generating,
}: {
  url: string;
  setUrl: (s: string) => void;
  level: Level;
  setLevel: (s: Level) => void;
  source: string | null;
  setSource: (s: string | null) => void;
  onGenerate: () => void;
  generating: boolean;
}) {
  return (
    <div>
      <div style={LABEL}>Step 1 — Add your audio</div>
      <div style={{ background: "var(--bg2)", border: ".5px solid var(--border)", borderRadius: "var(--radius-xl)", padding: "22px 24px", boxShadow: "var(--shadow-sm)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, marginBottom: 16, flexWrap: "wrap" }}>
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 21, color: "var(--text)" }}>What would you like to listen to?</h2>
          <div style={{ display: "flex", gap: 4 }}>
            {LEVELS.map((l) => (
              <button
                key={l}
                onClick={() => setLevel(l)}
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  padding: "5px 10px",
                  borderRadius: "var(--radius-sm)",
                  cursor: "pointer",
                  fontFamily: "var(--font-sans)",
                  border: ".5px solid " + (level === l ? "var(--violet-border)" : "transparent"),
                  background: level === l ? "var(--violet-dim)" : "transparent",
                  color: level === l ? "var(--violet)" : "var(--text3)",
                }}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, background: "var(--bg)", border: ".5px solid var(--border2)", borderRadius: "var(--radius-lg)", padding: "12px 16px", marginBottom: 16 }}>
          <Icon name="listening" size={18} style={{ color: "var(--text3)", flexShrink: 0 }} />
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste a YouTube or podcast URL — or use the sample episode…"
            style={{ flex: 1, border: 0, outline: 0, background: "transparent", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--text)" }}
          />
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: 8 }}>
            {SOURCES.map((g) => {
              const on = source === g.key;
              return (
                <button
                  key={g.key}
                  onClick={() => setSource(on ? null : g.key)}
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
          <Button variant="primary" onClick={onGenerate} disabled={generating}>
            <Icon name={generating ? "clock" : "listening"} size={15} /> {generating ? "Preparing…" : "Load & transcribe"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Player({
  level,
  source,
  title,
  lines,
  dur,
  time,
  playing,
  hasVideo,
  videoHostRef,
  onToggle,
  onSeek,
  onWord,
  sel,
  saved,
  onSave,
  onRetryWord,
}: {
  level: string;
  source: string | null;
  title: string;
  lines: Line[];
  dur: number;
  time: number;
  playing: boolean;
  hasVideo: boolean;
  videoHostRef: React.RefObject<HTMLDivElement | null>;
  onToggle: () => void;
  onSeek: (t: number) => void;
  onWord: (tok: string, sentence: string) => void;
  sel: WordSelection | null;
  saved: string[];
  onSave: (w: string) => void;
  onRetryWord: () => void;
}) {
  const active = lines.reduce((acc, l, i) => (time >= l.t ? i : acc), 0);
  const lineRefs = useRef<Record<number, HTMLParagraphElement | null>>({});
  useEffect(() => {
    const el = lineRefs.current[active];
    const box = el && (el.closest("[data-tx]") as HTMLElement | null);
    if (el && box) {
      const top = el.offsetTop - box.offsetTop - 60;
      if (Math.abs(box.scrollTop - top) > 80) box.scrollTop = top;
    }
  }, [active]);

  return (
    <div>
      <div style={LABEL}>Step 2 — Listen &amp; follow</div>
      <div style={{ background: "var(--bg2)", border: ".5px solid var(--border)", borderRadius: "var(--radius-xl)", padding: "20px 22px", boxShadow: "var(--shadow-sm)" }}>
        {hasVideo && (
          <div style={{ position: "relative", width: "100%", aspectRatio: "16 / 9", borderRadius: "var(--radius-lg)", overflow: "hidden", background: "#000", marginBottom: 16 }}>
            <div ref={videoHostRef} style={{ position: "absolute", inset: 0 }} />
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
          <div>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 18, color: "var(--text)", lineHeight: 1.25 }}>{title}</div>
            <div style={{ fontSize: 11.5, color: "var(--text3)", marginTop: 3 }}>{SOURCES.find((s) => s.key === source)?.label || "Podcast"} · {level}</div>
          </div>
          <span style={{ fontSize: 11, fontWeight: 600, color: "var(--violet)", background: "var(--violet-dim)", borderRadius: "var(--radius-full)", padding: "3px 10px" }}>Auto-transcribed</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
          <button onClick={onToggle} style={{ width: 46, height: 46, flexShrink: 0, borderRadius: "50%", border: 0, background: "var(--violet)", color: "#fff", display: "grid", placeItems: "center", cursor: "pointer" }}>
            <Icon name={playing ? "x" : "chevronRight"} size={20} style={{ marginLeft: playing ? 0 : 2 }} />
          </button>
          <div style={{ flex: 1 }}>
            <div
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                onSeek(((e.clientX - r.left) / r.width) * dur);
              }}
              style={{ height: 6, borderRadius: 3, background: "var(--border2)", cursor: "pointer", position: "relative" }}
            >
              <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: (time / dur) * 100 + "%", background: "var(--violet)", borderRadius: 3 }} />
              <div style={{ position: "absolute", left: `calc(${(time / dur) * 100}% - 6px)`, top: -3, width: 12, height: 12, borderRadius: "50%", background: "var(--violet)", border: "2px solid var(--bg2)" }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, fontSize: 11, color: "var(--text3)" }}>
              <span>{fmt(time)}</span>
              <span>{fmt(dur)}</span>
            </div>
          </div>
        </div>

        <div data-tx style={{ maxHeight: 300, overflowY: "auto", borderTop: ".5px solid var(--border2)", paddingTop: 14 }}>
          {lines.map((l, i) => {
            const on = i === active;
            return (
              <p
                key={i}
                ref={(el) => {
                  lineRefs.current[i] = el;
                }}
                onClick={() => onSeek(l.t)}
                style={{ display: "flex", gap: 12, padding: "6px 8px", borderRadius: "var(--radius-md)", cursor: "pointer", background: on ? "var(--violet-dim)" : "transparent", transition: "background .2s", margin: 0 }}
              >
                <span style={{ fontSize: 11, color: on ? "var(--violet)" : "var(--text3)", fontVariantNumeric: "tabular-nums", paddingTop: 4, flexShrink: 0, width: 30 }}>{fmt(l.t)}</span>
                <span style={{ fontFamily: "var(--font-serif)", fontSize: 15.5, lineHeight: 1.6, color: on ? "var(--text)" : "var(--text2)" }}>
                  {l.s.split(/(\s+)/).map((tok, k) => {
                    if (!/[A-Za-z]/.test(tok)) return <span key={k}>{tok}</span>;
                    const clean = tok.replace(/[^A-Za-z'-]/g, "");
                    const isSaved = saved.some((w) => w.toLowerCase() === clean.toLowerCase());
                    const isSel = sel && sel.word.toLowerCase() === clean.toLowerCase();
                    return (
                      <span
                        key={k}
                        onClick={(e) => {
                          e.stopPropagation();
                          onWord(tok, l.s);
                        }}
                        style={{ cursor: "pointer", borderRadius: 3, color: isSel ? "var(--violet)" : isSaved ? "var(--green)" : "inherit", boxShadow: isSaved ? "inset 0 -1.5px 0 var(--green-border)" : "none", background: isSel ? "rgba(138,90,74,.16)" : "transparent" }}
                      >
                        {tok}
                      </span>
                    );
                  })}
                </span>
              </p>
            );
          })}
        </div>

        {sel && <WordCard sel={sel} saved={saved} onSave={onSave} onRetry={onRetryWord} />}

        {saved.length > 0 && (
          <div style={{ marginTop: 18 }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--text3)", marginBottom: 10 }}>Saved from this episode</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {saved.map((w) => (
                <span key={w} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12.5, color: "var(--green)", background: "var(--green-dim)", border: ".5px solid var(--green-border)", borderRadius: "var(--radius-full)", padding: "4px 11px" }}>
                  <Icon name="check" size={11} /> {w}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ListeningView({ userLevel }: { userLevel: Level }) {
  const [url, setUrl] = useState("");
  const [level, setLevel] = useState<Level>(userLevel);
  const [source, setSource] = useState<string | null>("podcast");
  const [session, setSession] = useState(false);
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
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [lines, setLines] = useState<Line[]>(SAMPLE_LINES);
  const [dur, setDur] = useState(SAMPLE_DUR);
  const [title, setTitle] = useState(SAMPLE_TITLE);
  const [videoId, setVideoId] = useState<string | null>(null);

  const yt = useYouTube(videoId, {
    onTime: (t) => setTime(Math.min(t, dur)),
    onPlayingChange: setPlaying,
    onError: () =>
      setError("This video can't be embedded, so there's no audio — the transcript still works."),
  });

  function togglePlay() {
    if (videoId) {
      // State syncs back via the player's onStateChange.
      if (playing) yt.pause();
      else yt.play();
    } else {
      setPlaying((p) => !p);
    }
  }

  function seekTo(t: number) {
    const clamped = Math.max(0, Math.min(dur, t));
    setTime(clamped);
    if (videoId) yt.seek(clamped);
  }

  const quizStartedAt = useRef<number>(0);
  const sessionRecorded = useRef(false);

  const total = questions.length || 5;
  const answeredAll = Object.keys(answers).length >= total && total > 0;

  useEffect(() => {
    if (answeredAll && quizStartedAt.current && !sessionRecorded.current) {
      sessionRecorded.current = true;
      const mins = (Date.now() - quizStartedAt.current) / 60000;
      recordSession("listening", mins);
    }
  }, [answeredAll]);
  const score = Object.entries(answers).filter(
    ([qi, oi]) => questions[Number(qi)] && questions[Number(qi)].correct === oi,
  ).length;
  const tutorIntro: TutorMessage = {
    role: "tutor",
    text: `Nicely done — ${score}/${total} at ${level}. Want to dig into anything you heard? Ask about a phrase, the speaker's tone, or a tricky word.`,
  };
  const tutorMessages =
    messages.length > 0 ? messages : answeredAll ? [tutorIntro] : [];
  const stage = !session
    ? "add"
    : answeredAll
      ? "tutor"
      : Object.keys(answers).length
        ? "quiz"
        : "listen";
  const current = ["add", "listen", "quiz", "tutor"].indexOf(stage);
  const transcriptText = lines.map((l) => l.s).join(" ");

  // Auto-cross-off a planned "listening" task when the tutor (feedback) stage
  // is reached, if one was scheduled this week.
  const autoCompletedRef = useRef(false);
  useEffect(() => {
    if (stage === "tutor" && !autoCompletedRef.current) {
      autoCompletedRef.current = true;
      void recordSkillCompletion("listening");
    }
  }, [stage]);

  useEffect(() => {
    // The YouTube player drives time itself; only the sample needs the fake clock.
    if (videoId || !playing) return;
    const id = setInterval(() => {
      setTime((t) => {
        const n = t + 0.5;
        if (n >= dur) {
          setPlaying(false);
          return dur;
        }
        return n;
      });
    }, 500);
    return () => clearInterval(id);
  }, [playing, dur, videoId]);

  async function generate() {
    setGenerating(true);
    setError(null);

    // Real transcript when a URL is pasted; the sample episode otherwise.
    let useLines = SAMPLE_LINES;
    let useDur = SAMPLE_DUR;
    let useTitle = SAMPLE_TITLE;
    let useVideoId: string | null = null;
    if (url.trim()) {
      try {
        const res = await fetch("/api/listening/transcript", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url }),
        });
        // Read as text first — an empty/non-JSON body (e.g. a crashed route
        // returning a blank 500) must not throw "Unexpected end of JSON input"
        // and mask the real failure.
        const raw = await res.text();
        const data = raw ? JSON.parse(raw) : null;
        if (!res.ok) {
          throw new Error(data?.error || `Couldn't fetch that transcript (${res.status}).`);
        }
        useLines = data.lines as Line[];
        useDur = data.duration as number;
        useTitle = data.title as string;
        useVideoId = (data.videoId as string) ?? null;
      } catch (e) {
        setGenerating(false);
        setError(e instanceof Error ? e.message : "Couldn't fetch that transcript.");
        return;
      }
    }

    const text = useLines.map((l) => l.s).join(" ");
    const result = await makeQuiz(text, level);
    setGenerating(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    setLines(useLines);
    setDur(useDur);
    setTitle(useTitle);
    setVideoId(useVideoId);
    setSession(true);
    setQuestions(result.questions);
    setAnswers({});
    setOpenQ(0);
    setSel(null);
    setSaved([]);
    setMessages([]);
    setTutorError(null);
    setTime(0);
    setPlaying(false);
    quizStartedAt.current = Date.now();
    sessionRecorded.current = false;
    setTimeout(() => {
      const el = document.getElementById("ls-lsession");
      if (el) window.scrollTo({ top: el.offsetTop - 20, behavior: "smooth" });
    }, 60);
  }

  async function onWord(rawTok: string, sentence: string) {
    const word = rawTok.replace(/[^A-Za-z'-]/g, "");
    if (!word) return;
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
    const base = messages.length > 0 ? messages : answeredAll ? [tutorIntro] : [];
    const next: TutorMessage[] = [...base, { role: "user", text }];
    setMessages(next);
    await requestTutor(next, text);
  }

  async function requestTutor(history: TutorMessage[], question: string) {
    setTutorError(null);
    setThinking(true);
    const reply = await askTutor(transcriptText, history, question, level);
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
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--text3)", marginBottom: 6 }}>Listening</div>
      <h1 style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: 36, color: "var(--text)", marginBottom: 24 }}>
        Listen, follow, <em style={{ fontStyle: "italic", color: "var(--rose)" }}>understand.</em>
      </h1>

      <Stepper steps={STEPS} current={current} />
      <div onClick={(e) => e.stopPropagation()}>
        <AddCard url={url} setUrl={setUrl} level={level} setLevel={setLevel} source={source} setSource={setSource} onGenerate={generate} generating={generating} />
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
        <div id="ls-lsession" style={{ marginTop: 40 }}>
          <div style={{ textAlign: "center", fontSize: 11, fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--text3)", marginBottom: 24 }}>
            Listening session in progress
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1.15fr 1fr 1fr", gap: 22, alignItems: "start" }}>
            <div onClick={(e) => e.stopPropagation()}>
              <Player level={level} source={source} title={title} lines={lines} dur={dur} time={time} playing={playing} hasVideo={!!videoId} videoHostRef={yt.hostRef} onToggle={togglePlay} onSeek={seekTo} onWord={onWord} sel={sel} saved={saved} onSave={saveWord} onRetryWord={() => sel && void lookUp(sel.word, sel.sentence)} />
            </div>
            <QuizPanel questions={questions} answers={answers} onAnswer={answer} open={openQ} setOpen={setOpenQ} />
            <Tutor unlocked={answeredAll} messages={tutorMessages} onSend={sendTutor} thinking={thinking} error={messages.at(-1)?.role === "user" ? tutorError : null} onRetry={retryTutor} total={total} />
          </div>
        </div>
      )}
    </main>
  );
}
