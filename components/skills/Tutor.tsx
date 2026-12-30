"use client";

import { useState } from "react";
import { AiError } from "./AiError";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { SectionTitle } from "@/components/ui/PageHeader";
import type { TutorMessage } from "@/lib/skills/ai";
import { APP_NAME } from "@/lib/brand";

/** The AI tutor. It opens after the quiz. */
export function Tutor({
  messages,
  onSend,
  thinking,
  error,
  onRetry,
  word,
  lastPart,
}: {
  messages: TutorMessage[];
  onSend: (text: string) => void;
  thinking: boolean;
  /** Why the last question got no answer, if it failed. */
  error: string | null;
  onRetry: () => void;
  /** A word the learner looked up in this text, to suggest a question about. */
  word?: string;
  /** "final paragraph", "last part of the recording" */
  lastPart: string;
}) {
  const [input, setInput] = useState("");
  const suggestions = [
    ...(word ? [`What does “${word}” mean in context?`] : []),
    "Give me a harder text",
    `Explain the ${lastPart}`,
  ];

  function send(text = input) {
    const t = text.trim();
    if (!t || thinking) return;
    onSend(t);
    setInput("");
  }

  return (
    <section aria-labelledby="tutor-title">
      <SectionTitle id="tutor-title" step={3}>
        AI tutor
      </SectionTitle>

      <div className="mt-3 border-t border-border2 pt-4">
        <div role="log" aria-label="Conversation" className="flex flex-col gap-4">
          {messages.map((m, i) =>
            m.role === "tutor" ? (
              <div key={i}>
                <TutorName />
                <p className="whitespace-pre-line text-base text-text">{m.text}</p>
              </div>
            ) : (
              <p
                key={i}
                className="max-w-[92%] self-end whitespace-pre-line rounded-md bg-rose-dim px-4 py-3 text-base text-text"
              >
                <span className="sr-only">You: </span>
                {m.text}
              </p>
            ),
          )}
          {thinking && (
            <div>
              <TutorName />
              <span className="flex gap-1 py-2" aria-hidden="true">
                {[0, 1, 2].map((d) => (
                  <span
                    key={d}
                    className="ls-dot size-1.5 rounded-full bg-text3"
                    style={{ animationDelay: `${d * 0.15}s` }}
                  />
                ))}
              </span>
              <span className="sr-only">Writing an answer…</span>
            </div>
          )}
        </div>
        {error && !thinking && <AiError message={error} onRetry={onRetry} style={{ marginTop: 16 }} />}

        <div className="mt-5 flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <Button
              key={s}
              variant="outline"
              size="sm"
              className="!font-normal"
              onClick={() => send(s)}
              disabled={thinking}
            >
              {s}
            </Button>
          ))}
        </div>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="Your question"
            placeholder="Ask about the text…"
            className="min-h-11 min-w-0 flex-1 rounded-md border border-field bg-bg2 px-3 text-base text-text placeholder:text-text3"
          />
          <Button
            type="submit"
            aria-label="Send question"
            className="!px-3"
            disabled={thinking || !input.trim()}
          >
            <Icon name="chevronUp" size={18} />
          </Button>
        </form>
      </div>
    </section>
  );
}

function TutorName() {
  return (
    <p className="mb-1 flex items-center gap-2 text-sm font-bold text-rose">
      <Icon name="chat" size={16} />
      {APP_NAME} tutor
    </p>
  );
}
