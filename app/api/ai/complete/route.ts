import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import {
  anthropicModelForTask,
  groqModelForTask,
  groqReasoningOptions,
  isAiTask,
  maxTokensForTask,
  type AiTask,
} from "@/lib/ai/config";
import { getCachedAiResponse, setCachedQuizResponse } from "@/lib/ai/response-cache";
import { getUser } from "@/lib/firebase/auth";
import { isFirebaseConfigured } from "@/lib/firebase/admin";
import { checkAiRateLimit } from "@/lib/rate-limit";

/**
 * Server-side AI completion for the skill screens. Auth-gated; the uid is never
 * trusted from the body. Provider is chosen by which key is present:
 *   1. GROQ_API_KEY     → Groq (OpenAI-compatible chat completions)
 *   2. ANTHROPIC_API_KEY → Claude
 *   3. neither          → 503, and the client screens say AI is not configured.
 *
 * Optional `task` routes cheap calls (lookup, tutor) to a smaller Groq model and
 * caps output tokens per task. Optional `cacheKey` returns a cached quiz response
 * when the same passage/level was generated recently.
 */
const DEFAULT_TASK: AiTask = "quiz";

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
    throw new Error(`Groq request failed (${res.status}): ${detail.slice(0, 200)}`);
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

  let body: { prompt?: unknown; task?: unknown; cacheKey?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { prompt, task: rawTask, cacheKey } = body;
  if (typeof prompt !== "string" || !prompt.trim()) {
    return NextResponse.json({ error: "Invalid prompt" }, { status: 400 });
  }

  const task: AiTask = isAiTask(rawTask) ? rawTask : DEFAULT_TASK;

  if (user) {
    const limit = await checkAiRateLimit(user.uid);
    if (!limit.ok) {
      return NextResponse.json({ error: limit.message }, { status: 429 });
    }
  }

  if (typeof cacheKey === "string" && cacheKey.startsWith("quiz:")) {
    const cached = await getCachedAiResponse(cacheKey);
    if (cached) return NextResponse.json({ text: cached, cached: true });
  }

  try {
    const text = groqKey
      ? await completeWithGroq(groqKey, prompt, task)
      : await completeWithAnthropic(anthropicKey!, prompt, task);

    if (typeof cacheKey === "string" && cacheKey.startsWith("quiz:") && text) {
      await setCachedQuizResponse(cacheKey, text);
    }

    return NextResponse.json({ text });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "AI request failed";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
