import "server-only";
import { createHash } from "crypto";
import { getTtlEntry, setTtlEntry } from "@/lib/server/ttl-store";

const COLLECTION = "ai_response_cache";
const QUIZ_TTL_MS = Number(process.env.QUIZ_CACHE_TTL_MS || 24 * 60 * 60 * 1000);

export function quizCacheKey(text: string, level: string, n: number): string {
  const digest = createHash("sha256")
    .update(`${level}\0${n}\0${text}`)
    .digest("hex")
    .slice(0, 32);
  return `quiz:${digest}`;
}

export async function getCachedAiResponse(key: string): Promise<string | null> {
  return getTtlEntry<string>(COLLECTION, key);
}

export async function setCachedAiResponse(key: string, text: string, ttlMs: number): Promise<void> {
  await setTtlEntry(COLLECTION, key, text, ttlMs);
}

export async function setCachedQuizResponse(key: string, text: string): Promise<void> {
  await setCachedAiResponse(key, text, QUIZ_TTL_MS);
}
