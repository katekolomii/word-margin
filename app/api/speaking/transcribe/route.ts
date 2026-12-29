import { NextResponse } from "next/server";
import { AI_BUSY_MESSAGE } from "@/lib/ai/config";
import { isFirebaseConfigured } from "@/lib/firebase/admin";
import { getUser } from "@/lib/firebase/auth";
import { checkSpeakingRateLimit } from "@/lib/rate-limit";

/**
 * Transcribe a recorded speaking answer with Groq Whisper (OpenAI-compatible
 * audio endpoint). The browser sends the recorded blob as multipart form-data;
 * we forward it to Groq with the API key, which never reaches the client.
 */
const GROQ_TRANSCRIBE_URL =
  "https://api.groq.com/openai/v1/audio/transcriptions";
const MODEL = process.env.GROQ_WHISPER_MODEL || "whisper-large-v3-turbo";
// Vercel rejects request bodies over 4.5 MB before they reach this route.
const MAX_BYTES = 4 * 1024 * 1024;

export async function POST(request: Request) {
  const user = await getUser();
  if (!user && isFirebaseConfigured()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Transcription is not configured." },
      { status: 503 },
    );
  }

  let inForm: FormData;
  try {
    inForm = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = inForm.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "No audio provided" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "That recording is too long. Please record a shorter answer." },
      { status: 413 },
    );
  }

  const language = inForm.get("language");

  if (user) {
    const limit = await checkSpeakingRateLimit(user.uid);
    if (!limit.ok) {
      return NextResponse.json({ error: limit.message }, { status: 429 });
    }
  }

  // fetch sets the multipart boundary itself when the body is FormData.
  const groqForm = new FormData();
  groqForm.append("file", file, file.name || "answer.webm");
  groqForm.append("model", MODEL);
  groqForm.append("response_format", "json");
  if (typeof language === "string" && /^[a-z]{2}$/.test(language)) {
    groqForm.append("language", language);
  }

  try {
    const res = await fetch(GROQ_TRANSCRIBE_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: groqForm,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      // Provider details can reveal our setup: keep them in the server log.
      console.error("Groq transcription failed", res.status, data?.error?.message);
      return res.status === 429
        ? NextResponse.json({ error: AI_BUSY_MESSAGE }, { status: 429 })
        : NextResponse.json(
            { error: "Couldn't transcribe your recording. Please try again." },
            { status: 502 },
          );
    }
    return NextResponse.json({ text: String(data?.text ?? "").trim() });
  } catch {
    return NextResponse.json(
      { error: "Could not reach the transcription service." },
      { status: 502 },
    );
  }
}
