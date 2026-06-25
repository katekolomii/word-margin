import "server-only";
import { getTtlEntry, setTtlEntry } from "@/lib/server/ttl-store";

const COLLECTION = "ai_response_cache";
const QUIZ_TTL_MS = Number(process.env.QUIZ_CACHE_TTL_MS || 24 * 60 * 60 * 1000);

export async function getCachedAiResponse(key: string): Promise<string | null> {
  return getTtlEntry<string>(COLLECTION, key);
}

async function setCachedAiResponse(key: string, text: string, ttlMs: number): Promise<void> {
  await setTtlEntry(COLLECTION, key, text, ttlMs);
}

export async function setCachedQuizResponse(key: string, text: string): Promise<void> {
  await setCachedAiResponse(key, text, QUIZ_TTL_MS);
}
