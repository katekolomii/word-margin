"use client";

import { Fragment } from "react";
import { Icon, type IconName } from "./Icon";

export type Step = { key: string; label: string; icon: IconName };

/**
 * The 4-step progress header shared by every skill screen. Completed steps show
 * a green check; the active step is violet on a violet-dim pill; later steps are
 * muted.
 */
export function Stepper({ steps, current }: { steps: Step[]; current: number }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 4,
        flexWrap: "wrap",
        marginBottom: 30,
      }}
    >
      {steps.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <Fragment key={s.key}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
                padding: "6px 13px",
                borderRadius: "var(--radius-full)",
                background: active ? "var(--violet-dim)" : "transparent",
                color: active ? "var(--violet)" : done ? "var(--text2)" : "var(--text3)",
                fontSize: 12.5,
                fontWeight: active ? 600 : 400,
              }}
            >
              <Icon
                name={done ? "check" : s.icon}
                size={14}
                style={{
                  color: done
                    ? "var(--green)"
                    : active
                      ? "var(--violet)"
                      : "var(--text3)",
                }}
              />
              {s.label}
            </div>
            {i < steps.length - 1 && (
              <div style={{ width: 34, height: ".5px", background: "var(--border)" }} />
            )}
          </Fragment>
        );
      })}
    </div>
  );
}
