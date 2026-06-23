import { NextResponse } from "next/server";
import {
  getCachedTranscript,
  setCachedTranscript,
  type TranscriptLine,
} from "@/lib/listening/transcript-cache";
import { getUser } from "@/lib/firebase/auth";
import { isFirebaseConfigured } from "@/lib/firebase/admin";
import { checkTranscriptRateLimit } from "@/lib/rate-limit";

/**
 * Resolves a YouTube video's transcript into timestamped lines for the Listening
 * player. Auth-gated; the uid is never trusted from the body.
 *
 * Providers are tried in order, first available wins:
 *   1. Supadata (SUPADATA_API_KEY) — hosted, maintained, handles the anti-bot
 *      and proxy layer; the production-solid path.
 *   2. Direct watch-page scrape — zero-config fallback so the feature works out
 *      of the box, but brittle (YouTube changes the page shape and rate-limits
 *      datacenter IPs). Fine for local/dev; flip on Supadata for production.
 *
 * Note: the official YouTube Data API can't be used here — captions.download
 * requires the video owner's OAuth, so it can't read arbitrary public videos.
 */

type Transcript = { lines: TranscriptLine[]; duration: number };

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
const FETCH_TIMEOUT_MS = 12_000;
const SUPADATA_BASE = process.env.SUPADATA_API_URL || "https://api.supadata.ai/v1";

/** fetch with an abort-on-timeout so a hung upstream can't hang the route. */
function fetchT(url: string, init?: RequestInit): Promise<Response> {
  return fetch(url, { ...init, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
}

/** Pull the 11-char video id out of any common YouTube URL (or a bare id). */
function parseVideoId(input: string): string | null {
  const raw = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(raw)) return raw;
  try {
    const u = new URL(raw);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = u.pathname.slice(1, 12);
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host.endsWith("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
      const m = u.pathname.match(/\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/);
      if (m) return m[1];
    }
  } catch {
    /* not a URL */
  }
  return null;
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&#39;": "'",
  "&apos;": "'",
  "&quot;": '"',
  "&lt;": "<",
  "&gt;": ">",
  "&#160;": " ",
  "&nbsp;": " ",
};

function decode(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;|&#39;|&apos;|&quot;|&lt;|&gt;|&#160;|&nbsp;/g, (m) => ENTITIES[m] ?? m)
    .replace(/\s+/g, " ")
    .trim();
}

/** Video title via YouTube's official, unauthenticated oEmbed endpoint. */
async function getTitle(videoId: string): Promise<string> {
  try {
    const res = await fetchT(
      `https://www.youtube.com/oembed?url=https://youtu.be/${videoId}&format=json`,
    );
    if (!res.ok) return "YouTube audio";
    const data = (await res.json()) as { title?: string };
    return data.title || "YouTube audio";
  } catch {
    return "YouTube audio";
  }
}


/** Provider 1 — Supadata hosted transcript API. */
async function viaSupadata(videoId: string, apiKey: string): Promise<Transcript> {
  // mode=native: only fetch existing captions, never AI-generate. Avoids the
  // higher per-request credit cost of Supadata's AI fallback; if a video has no
  // captions we'd rather fail over to the scraper than silently bill for one.
  const res = await fetchT(
    `${SUPADATA_BASE}/youtube/transcript?videoId=${videoId}&lang=en&text=false&mode=native`,
    { headers: { "x-api-key": apiKey } },
  );
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Supadata request failed (${res.status}): ${detail.slice(0, 160)}`);
  }
  const data = (await res.json()) as {
    content?: { text?: string; offset?: number; duration?: number }[];
  };
  const segs = data.content ?? [];
  const lines: TranscriptLine[] = [];
  let endMs = 0;
  for (const seg of segs) {
    const text = decode(seg.text ?? "");
    if (!text) continue;
    const offset = seg.offset ?? 0;
    lines.push({ t: Math.round(offset / 1000), s: text });
    endMs = Math.max(endMs, offset + (seg.duration ?? 0));
  }
  if (lines.length === 0) throw new Error("No captions returned.");
  return { lines, duration: Math.round(endMs / 1000) || lines[lines.length - 1].t + 4 };
}

type CaptionTrack = { baseUrl: string; languageCode: string; kind?: string };

/** Provider 2 — scrape the watch page's ytInitialPlayerResponse. */
async function viaScrape(videoId: string): Promise<Transcript> {
  const res = await fetchT(`https://www.youtube.com/watch?v=${videoId}&hl=en`, {
    headers: {
      "User-Agent": UA,
      "Accept-Language": "en-US,en;q=0.9",
      Cookie: "CONSENT=YES+1",
    },
  });
  if (!res.ok) throw new Error(`Could not load the video (${res.status}).`);
  const html = await res.text();

  const start = html.indexOf("ytInitialPlayerResponse");
  if (start === -1) throw new Error("This video can't be transcribed.");
  const brace = html.indexOf("{", start);
  // Walk braces to extract the JSON object (nested braces and strings within).
  let depth = 0;
  let inStr = false;
  let esc = false;
  let end = -1;
  for (let i = brace; i < html.length; i++) {
    const c = html[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }
  if (end === -1) throw new Error("This video can't be transcribed.");

  let player: {
    captions?: { playerCaptionsTracklistRenderer?: { captionTracks?: CaptionTrack[] } };
    videoDetails?: { lengthSeconds?: string };
    playabilityStatus?: { status?: string; reason?: string };
  };
  try {
    player = JSON.parse(html.slice(brace, end));
  } catch {
    throw new Error("This video can't be transcribed.");
  }
  if (player.playabilityStatus?.status && player.playabilityStatus.status !== "OK") {
    throw new Error(player.playabilityStatus.reason || "This video is unavailable.");
  }

  const tracks = player.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
  const track =
    tracks.find((t) => t.languageCode === "en" && t.kind !== "asr") ||
    tracks.find((t) => t.languageCode.startsWith("en")) ||
    tracks[0];
  if (!track) throw new Error("This video has no captions to transcribe.");

  const ttUrl = track.baseUrl + (track.baseUrl.includes("fmt=") ? "" : "&fmt=json3");
  const ttRes = await fetchT(ttUrl, {
    headers: { "User-Agent": UA, "Accept-Language": "en" },
  });
  if (!ttRes.ok) throw new Error("Couldn't load this video's captions.");
  const tt = (await ttRes.json()) as {
    events?: { tStartMs?: number; segs?: { utf8?: string }[] }[];
  };
  const lines: TranscriptLine[] = [];
  for (const ev of tt.events ?? []) {
    if (!ev.segs) continue;
    const text = decode(ev.segs.map((s) => s.utf8 ?? "").join(""));
    if (!text) continue;
    lines.push({ t: Math.round((ev.tStartMs ?? 0) / 1000), s: text });
  }
  if (lines.length === 0) throw new Error("This video has no captions to transcribe.");
  const duration = Number(player.videoDetails?.lengthSeconds) || lines[lines.length - 1].t + 4;
  return { lines, duration };
}

export async function POST(request: Request) {
  try {
    return await handle(request);
  } catch (e) {
    // Last-resort guard: never let the route return an empty body, which would
    // surface client-side as "Unexpected end of JSON input" instead of a usable
    // message (e.g. if getUser()/Firebase admin throws).
    const msg = e instanceof Error ? e.message : "Something went wrong.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

async function handle(request: Request) {
  const user = await getUser();
  if (!user && isFirebaseConfigured()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { url?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (typeof body.url !== "string" || !body.url.trim()) {
    return NextResponse.json({ error: "Paste a YouTube link first." }, { status: 400 });
  }

  const videoId = parseVideoId(body.url);
  if (!videoId) {
    return NextResponse.json(
      { error: "That doesn't look like a YouTube link." },
      { status: 400 },
    );
  }

  const cached = await getCachedTranscript(videoId);
  if (cached) {
    return NextResponse.json({
      videoId,
      title: cached.title,
      lines: cached.lines,
      duration: cached.duration,
      cached: true,
    });
  }

  if (user) {
    const limit = await checkTranscriptRateLimit(user.uid);
    if (!limit.ok) {
      return NextResponse.json({ error: limit.message }, { status: 429 });
    }
  }

  const supadataKey = process.env.SUPADATA_API_KEY;
  const providers: Array<{ name: "supadata" | "scrape"; run: () => Promise<Transcript> }> = [];
  if (supadataKey) {
    providers.push({ name: "supadata", run: () => viaSupadata(videoId, supadataKey) });
  }
  providers.push({ name: "scrape", run: () => viaScrape(videoId) });

  let transcript: Transcript | null = null;
  let provider: "supadata" | "scrape" | null = null;
  let lastErr: unknown = null;
  for (const p of providers) {
    try {
      transcript = await p.run();
      provider = p.name;
      break;
    } catch (e) {
      lastErr = e;
    }
  }

  if (!transcript || !provider) {
    const msg =
      lastErr instanceof Error ? lastErr.message : "Couldn't fetch that transcript.";
    return NextResponse.json({ error: msg }, { status: 502 });
  }

  const title = await getTitle(videoId);
  await setCachedTranscript(videoId, {
    lines: transcript.lines,
    duration: transcript.duration,
    title,
    provider,
  });

  return NextResponse.json({
    videoId,
    title,
    lines: transcript.lines,
    duration: transcript.duration,
  });
}
