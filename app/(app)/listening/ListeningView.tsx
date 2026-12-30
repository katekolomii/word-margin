"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/skills/Button";
import { Icon } from "@/components/skills/Icon";
import { LookupText } from "@/components/skills/LookupText";
import { Study, studyNote } from "@/components/skills/Study";
import { STUDY, useStudy } from "@/components/skills/useStudy";
import { ChoiceGroup } from "@/components/ui/ChoiceGroup";
import { SectionTitle } from "@/components/ui/PageHeader";
import { LEVELS, type Level } from "@/lib/data/topics";
import { makeQuiz } from "@/lib/skills/ai";
import type { SavedWordMap } from "@/lib/vocab";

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
  { value: "podcast", label: "Podcast" },
  { value: "news", label: "News" },
  { value: "talk", label: "Conversation" },
] as const;
type Source = (typeof SOURCES)[number]["value"];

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

const STEPS = [
  { key: "add", label: "Add audio" },
  { key: "listen", label: "Listen" },
  { key: "quiz", label: "Quiz" },
  { key: "tutor", label: "Tutor" },
];

/** Room taken by the sticky controls above the transcript, and by the menu below it. */
const COVERED_TOP = 96;
const COVERED_BOTTOM = 106;

export default function ListeningView({
  userLevel,
  savedWords,
}: {
  userLevel: Level;
  savedWords: SavedWordMap;
}) {
  const study = useStudy("listening", savedWords);
  const { words } = study;
  const [url, setUrl] = useState("");
  const [level, setLevel] = useState<Level>(userLevel);
  const [source, setSource] = useState<Source | null>("podcast");
  /** What the open recording is, for the line above it. */
  const [sourceLabel, setSourceLabel] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [lines, setLines] = useState<Line[]>(SAMPLE_LINES);
  const [dur, setDur] = useState(SAMPLE_DUR);
  const [title, setTitle] = useState(SAMPLE_TITLE);
  const [videoId, setVideoId] = useState<string | null>(null);

  const { hostRef, play, pause, seek } = useYouTube(videoId, {
    onTime: (t) => setTime(Math.min(t, dur)),
    onPlayingChange: setPlaying,
    onError: () =>
      setError("This video can't be played here, so there is no sound. The transcript still works."),
  });

  function togglePlay() {
    if (videoId) {
      // State syncs back via the player's onStateChange.
      if (playing) pause();
      else play();
    } else {
      setPlaying((p) => !p);
    }
  }

  function seekTo(t: number) {
    const clamped = Math.max(0, Math.min(dur, t));
    setTime(clamped);
    if (videoId) seek(clamped);
  }

  function onStep(step: number) {
    if (step !== STUDY && playing) togglePlay();
    study.go(step);
  }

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

  // Keep up with the voice, unless the learner has scrolled away or is reading a note.
  const active = lines.reduce((acc, l, i) => (time >= l.t ? i : acc), 0);
  const rows = useRef<(HTMLDivElement | null)[]>([]);
  const lastActive = useRef(0);
  const reading = words.sel !== null;
  useEffect(() => {
    const before = rows.current[lastActive.current]?.getBoundingClientRect();
    lastActive.current = active;
    const row = rows.current[active];
    if (!playing || reading || !row || !before) return;
    const bottom = window.innerHeight - COVERED_BOTTOM;
    const { top, bottom: end } = row.getBoundingClientRect();
    const wasInView = before.bottom > COVERED_TOP && before.top < bottom;
    if (wasInView && (top < COVERED_TOP || end > bottom)) row.scrollIntoView({ block: "center" });
  }, [active, playing, reading]);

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
    setLines(useLines);
    setDur(useDur);
    setTitle(useTitle);
    setVideoId(useVideoId);
    setSourceLabel(
      url.trim() ? (SOURCES.find((s) => s.value === source)?.label ?? "Your recording") : "Sample episode",
    );
    setTime(0);
    setPlaying(false);
    study.start(text, level, result.questions);
  }

  const form = (
    <section aria-labelledby="add-title">
      <SectionTitle id="add-title" step={0}>
        What would you like to listen to?
      </SectionTitle>
      <input
        type="url"
        inputMode="url"
        aria-labelledby="add-title"
        aria-describedby="add-help"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="Paste a YouTube or podcast link"
        className="mt-3 block min-h-12 w-full rounded-md border border-field bg-bg2 px-4 text-base text-text placeholder:text-text3"
      />
      <p id="add-help" className="mt-2 text-sm text-text3">
        Leave it empty to use the sample episode.
      </p>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-3">
          <ChoiceGroup
            label="Your level"
            options={LEVELS.map((l) => ({ value: l, label: l }))}
            value={level}
            onChange={setLevel}
          />
          <ChoiceGroup
            label="Kind of audio"
            options={SOURCES}
            value={source}
            onChange={(s) => setSource(s === source ? null : s)}
          />
        </div>
        <Button onClick={generate} disabled={generating}>
          <Icon name={generating ? "clock" : "listening"} size={18} />
          {generating ? "Preparing…" : "Start listening"}
        </Button>
      </div>
    </section>
  );

  return (
    <Study
      study={study}
      title="Listening"
      steps={STEPS}
      onStep={onStep}
      form={form}
      source={sourceLabel}
      error={error}
      lastPart="last part"
    >
      <section aria-labelledby="listen-title">
        <SectionTitle id="listen-title" step={1}>
          {title}
        </SectionTitle>
        <p className="mt-1 text-sm text-text3">
          {videoId ? "Automatic transcript." : "Transcript only: the sample has no sound."} Select a word to
          see its meaning.
        </p>
        {videoId && (
          <div className="relative mt-4 aspect-video w-full overflow-hidden rounded-md bg-black">
            <div ref={hostRef} className="absolute inset-0" />
          </div>
        )}

        <div className="sticky top-0 z-10 mt-4 flex items-center gap-4 border-b border-border2 bg-bg py-3">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? "Pause" : "Play"}
            className="flex size-12 shrink-0 items-center justify-center rounded-full bg-rose text-white transition-colors duration-150 hover:bg-indigo"
          >
            {playing ? (
              <Icon name="pause" size={22} className="stroke-[3]" />
            ) : (
              <Icon name="play" size={22} className="fill-current" />
            )}
          </button>
          <div className="min-w-0 flex-1">
            <input
              type="range"
              aria-label="Position"
              aria-valuetext={`${fmt(time)} of ${fmt(dur)}`}
              min={0}
              max={dur}
              step={1}
              value={time}
              onChange={(e) => seekTo(Number(e.target.value))}
              className="block h-6 w-full cursor-pointer accent-rose"
            />
            <div className="flex justify-between text-xs tabular-nums text-text3">
              <span>{fmt(time)}</span>
              <span>{fmt(dur)}</span>
            </div>
          </div>
        </div>

        <div className="mt-4" onClick={(e) => e.stopPropagation()}>
          <LookupText
            label="Transcript"
            text={lines.map((l) => l.s)}
            row={(i, line) => (
              <div
                ref={(el) => {
                  rows.current[i] = el;
                }}
                data-spoken={i === active || undefined}
                aria-current={i === active || undefined}
                onClick={(e) => {
                  // The note of a word opens inside its line on narrow screens.
                  if (!(e.target as Element).closest(".margin-note")) seekTo(lines[i].t);
                }}
                className={`flex cursor-pointer gap-3 rounded-md px-2 py-1 ${i === active ? "bg-rose-dim" : ""}`}
              >
                <span
                  className={`w-10 shrink-0 font-sans text-xs leading-8 tabular-nums ${
                    i === active ? "font-bold text-rose" : "text-text3"
                  }`}
                >
                  {fmt(lines[i].t)}
                </span>
                <div className="min-w-0 flex-1">{line}</div>
              </div>
            )}
            selected={words.selAt}
            note={studyNote(words)}
            noteLabel={`Note: ${words.sel?.word ?? ""}`}
            stageOf={words.stageOf}
            isNew={words.isNew}
            onWord={(word, at) => words.open(word, at, lines[at.paragraph].s)}
            onClose={words.close}
          />
        </div>
      </section>
    </Study>
  );
}
