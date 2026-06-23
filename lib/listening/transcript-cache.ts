import "server-only";

import { getTtlEntry, setTtlEntry } from "@/lib/server/ttl-store";

export type TranscriptLine = { t: number; s: string };

export type CachedTranscript = {
  lines: TranscriptLine[];
  duration: number;
  title: string;
  provider: "supadata" | "scrape";
};

const COLLECTION = "transcript_cache";
const TTL_MS = Number(process.env.TRANSCRIPT_CACHE_TTL_MS || 30 * 24 * 60 * 60 * 1000);

export async function getCachedTranscript(videoId: string): Promise<CachedTranscript | null> {
  return getTtlEntry<CachedTranscript>(COLLECTION, videoId);
}

export async function setCachedTranscript(
  videoId: string,
  value: CachedTranscript,
): Promise<void> {
  await setTtlEntry(COLLECTION, videoId, value, TTL_MS);
}
