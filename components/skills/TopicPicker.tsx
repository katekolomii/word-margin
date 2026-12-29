"use client";

import { useState, useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

function sample<T>(arr: T[], n: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(n, copy.length));
}

export function TopicPicker({
  topic,
  setTopic,
  options,
  placeholder = "Type your own topic, or pick one below…",
}: {
  topic: string;
  setTopic: (t: string) => void;
  options: string[];
  placeholder?: string;
}) {
  // Suggestions are random, so the server's pick never matches the browser's.
  // Render them only once hydrated.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [prevOptions, setPrevOptions] = useState(options);
  const [suggestions, setSuggestions] = useState(() => sample(options, 3));
  if (options !== prevOptions) {
    setPrevOptions(options);
    setSuggestions(sample(options, 3));
  }

  return (
    <div>
      <input
        type="text"
        placeholder={placeholder}
        value={topic}
        onChange={(e) => setTopic(e.target.value)}
        style={{
          width: "100%",
          padding: "13px 16px",
          borderRadius: "var(--radius-lg)",
          border: ".5px solid var(--border)",
          background: "var(--bg2)",
          fontFamily: "var(--font-sans)",
          fontSize: 14,
          color: "var(--text)",
          outline: "none",
          boxSizing: "border-box",
        }}
        onFocus={(e) => (e.currentTarget.style.borderColor = "var(--violet)")}
        onBlur={(e) => (e.currentTarget.style.borderColor = "var(--border)")}
      />
      <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        {hydrated && suggestions.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setTopic(s)}
            style={{
              padding: "6px 13px",
              borderRadius: "var(--radius-full)",
              border: `.5px solid ${topic === s ? "var(--violet-border)" : "var(--border2)"}`,
              background: topic === s ? "var(--violet-dim)" : "var(--bg2)",
              color: topic === s ? "var(--violet)" : "var(--text2)",
              fontSize: 13,
              cursor: "pointer",
              fontFamily: "var(--font-sans)",
              transition: "border-color .15s, background .15s, color .15s",
            }}
          >
            {s}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setSuggestions(sample(options, 3))}
          title="New suggestions"
          style={{
            padding: "5px 10px",
            borderRadius: "var(--radius-full)",
            border: ".5px solid var(--border2)",
            background: "transparent",
            color: "var(--text3)",
            fontSize: 16,
            lineHeight: 1,
            cursor: "pointer",
            transition: "color .15s",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = "var(--violet)")}
          onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text3)")}
        >
          ↺
        </button>
      </div>
    </div>
  );
}
