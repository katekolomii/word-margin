import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import {
  AI_BUSY_MESSAGE,
  anthropicModelForTask,
  groqModelForTask,
  groqReasoningOptions,
  maxTokensForTask,
  type AiTask,
} from "@/lib/ai/config";
import { AI_LIMITS } from "@/lib/ai/limits";
import { buildAiJob } from "@/lib/ai/requests";
import { getCachedAiResponse, setCachedQuizResponse } from "@/lib/ai/response-cache";
import { getUser } from "@/lib/firebase/auth";
import { isFirebaseConfigured } from "@/lib/firebase/admin";
import { checkAiRateLimit } from "@/lib/rate-limit";
import { parseQuiz } from "@/lib/skills/quiz";

/**
 * Server-side AI completion for the skill screens. Auth-gated; the uid is never
 * trusted from the body. Provider is chosen by which key is present:
 *   1. GROQ_API_KEY     → Groq (OpenAI-compatible chat completions)
 *   2. ANTHROPIC_API_KEY → Claude
 *   3. neither          → 503, and the client screens say AI is not configured.
 *
 * The body holds only a task and its inputs; `buildAiJob` checks them and writes
 * the prompt. The task picks the model and output cap, and a quiz for the same
 * passage and level is served from a shared cache.
 */

class ProviderError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function completeWithGroq(
  apiKey: string,
  prompt: string,
  task: AiTask,
): Promise<string> {
  const model = groqModelForTask(task);
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      ...groqReasoningOptions(model),
      temperature: 0.4,
      max_tokens: maxTokensForTask(task),
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new ProviderError(res.status, `Groq request failed (${res.status}): ${detail.slice(0, 200)}`);
  }
  const data = await res.json();
  const choice = data?.choices?.[0];
  const text = choice?.message?.content ?? "";
  // An empty or cut-off answer is a failure: report it, and don't cache it.
  if (!text.trim() || choice?.finish_reason === "length") {
    throw new Error("Groq returned an incomplete answer.");
  }
  return text;
}

async function completeWithAnthropic(
  apiKey: string,
  prompt: string,
  task: AiTask,
): Promise<string> {
  const client = new Anthropic({ apiKey });
  const message = await client.messages.create({
    model: anthropicModelForTask(task),
    max_tokens: maxTokensForTask(task),
    messages: [{ role: "user", content: prompt }],
  });
  return message.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
}

export async function POST(request: Request) {
  const user = await getUser();
  if (!user && isFirebaseConfigured()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const groqKey = process.env.GROQ_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  if (!groqKey && !anthropicKey) {
    return NextResponse.json({ error: "AI is not configured." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const built = buildAiJob(body);
  if (!built.ok) {
    return NextResponse.json({ error: built.error }, { status: built.status });
  }
  const { task, prompt, quiz } = built.job;

  if (user) {
    const limit = await checkAiRateLimit(user.uid);
    if (!limit.ok) {
      return NextResponse.json({ error: limit.message }, { status: 429 });
    }
  }

  if (quiz) {
    const cached = await getCachedAiResponse(quiz.cacheKey);
    if (cached) return NextResponse.json({ text: cached, cached: true });
  }

  try {
    const text = groqKey
      ? await completeWithGroq(groqKey, prompt, task)
      : await completeWithAnthropic(anthropicKey!, prompt, task);

    // Only share quizzes that work, so a bad reply isn't repeated all day.
    if (quiz && parseQuiz(text, quiz.level, AI_LIMITS.quizQuestions).kind === "questions") {
      await setCachedQuizResponse(quiz.cacheKey, text);
    }

    return NextResponse.json({ text });
  } catch (e) {
    // Provider details can reveal our setup: keep them in the server log.
    console.error("AI request failed", e);
    const status = (e as { status?: unknown } | null)?.status;
    return status === 429
      ? NextResponse.json({ error: AI_BUSY_MESSAGE }, { status: 429 })
      : NextResponse.json({ error: "The AI request failed. Please try again." }, { status: 502 });
  }
}
