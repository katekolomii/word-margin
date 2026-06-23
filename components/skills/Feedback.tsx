"use client";

import { useState } from "react";
import { Icon } from "./Icon";
import { Button } from "./Button";
import type { Correction } from "@/lib/skills/ai";

/** Circular grammar-accuracy score ring (0–100). */
export function ScoreRing({ score }: { score: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const tone = score >= 85 ? "var(--green)" : score >= 65 ? "var(--violet)" : "var(--rose)";
  return (
    <div style={{ position: "relative", width: 84, height: 84, flexShrink: 0 }}>
      <svg width="84" height="84" viewBox="0 0 84 84">
        <circle cx="42" cy="42" r={r} fill="none" stroke="var(--border2)" strokeWidth="7" />
        <circle
          cx="42"
          cy="42"
          r={r}
          fill="none"
          stroke={tone}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          transform="rotate(-90 42 42)"
          style={{ transition: "stroke-dashoffset .8s var(--ease)" }}
        />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: "var(--font-serif)", fontSize: 24, color: "var(--text)", lineHeight: 1 }}>
            {score}
          </div>
          <div style={{ fontSize: 8.5, letterSpacing: ".08em", textTransform: "uppercase", color: "var(--text3)" }}>
            / 100
          </div>
        </div>
      </div>
    </div>
  );
}

/** Flippable correction card: front = the learner's phrase, back = fix + why. */
export function FlipCard({
  card,
  onAdd,
  onDismiss,
  added,
  dismissed,
}: {
  card: Correction;
  onAdd: () => void;
  onDismiss: () => void;
  added: boolean;
  dismissed: boolean;
}) {
  const [flipped, setFlipped] = useState(false);
  if (dismissed) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div onClick={() => setFlipped((f) => !f)} style={{ perspective: 1000, cursor: "pointer", height: 132 }}>
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            transition: "transform .5s",
            transformStyle: "preserve-3d",
            transform: flipped ? "rotateY(180deg)" : "none",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              backfaceVisibility: "hidden",
              background: "var(--bg2)",
              border: ".5px solid var(--rose-border)",
              borderRadius: "var(--radius-lg)",
              padding: "16px 18px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 10, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", color: "var(--rose)" }}>
              <Icon name="x" size={11} /> Your phrase
            </span>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: 17, color: "var(--text)", lineHeight: 1.4 }}>
              “{card.mistake}”
            </div>
            <span style={{ fontSize: 11, color: "var(--text3)" }}>Tap to see why →</span>
          </div>
          <div
            style={{
              position: "absolute",
              inset: 0,
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
              background: "var(--bg2)",
              border: ".5px solid var(--green-border)",
              borderRadius: "var(--radius-lg)",
              padding: "16px 18px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 10, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", color: "var(--green)" }}>
              <Icon name="check" size={11} /> {card.correction}
            </span>
            <div style={{ fontSize: 13, color: "var(--text2)", lineHeight: 1.55 }}>{card.why}</div>
            <span style={{ fontSize: 11, color: "var(--text3)" }}>← Tap to flip back</span>
          </div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <Button variant={added ? "soft" : "primary"} size="sm" onClick={onAdd} disabled={added} style={{ flex: 1 }}>
          <Icon name={added ? "check" : "plus"} size={13} /> {added ? "In deck" : "Add to deck"}
        </Button>
        <Button variant="outline" size="sm" onClick={onDismiss}>
          Dismiss
        </Button>
      </div>
    </div>
  );
}
