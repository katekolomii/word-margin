import "server-only";
import { AI_DAILY_LIMIT, SPEAKING_DAILY_LIMIT, TRANSCRIPT_DAILY_LIMIT } from "@/lib/ai/config";
import { consumeWindowedCounter } from "@/lib/server/ttl-store";

const DAY_MS = 24 * 60 * 60 * 1000;
const RATE_COLLECTION = "rate_limits";

export async function checkAiRateLimit(
  userId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const result = await consumeWindowedCounter(
    RATE_COLLECTION,
    `${userId}_ai`,
    AI_DAILY_LIMIT,
    DAY_MS,
  );
  if (result.allowed) return { ok: true };
  return {
    ok: false,
    message: `Daily AI limit reached (${AI_DAILY_LIMIT} calls). Try again tomorrow.`,
  };
}

export async function checkTranscriptRateLimit(
  userId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const result = await consumeWindowedCounter(
    RATE_COLLECTION,
    `${userId}_transcript`,
    TRANSCRIPT_DAILY_LIMIT,
    DAY_MS,
  );
  if (result.allowed) return { ok: true };
  return {
    ok: false,
    message: `Daily transcript limit reached (${TRANSCRIPT_DAILY_LIMIT} videos). Try again tomorrow.`,
  };
}

export async function checkSpeakingRateLimit(
  userId: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const result = await consumeWindowedCounter(
    RATE_COLLECTION,
    `${userId}_speaking`,
    SPEAKING_DAILY_LIMIT,
    DAY_MS,
  );
  if (result.allowed) return { ok: true };
  return {
    ok: false,
    message: `Daily speaking limit reached (${SPEAKING_DAILY_LIMIT} recordings). Try again tomorrow.`,
  };
}
