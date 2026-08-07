"use client";

import type { ButtonHTMLAttributes, CSSProperties } from "react";

/**
 * LangSpace button, ported from the design system. Four variants:
 *  • primary  — solid violet, white text
 *  • soft     — violet-dim fill, violet text, hairline violet border
 *  • outline  — white, hairline border, hovers to violet
 *  • ghost    — text-only
 */
type Variant = "primary" | "soft" | "outline" | "ghost";
type Size = "sm" | "md" | "lg";

const SIZES: Record<Size, CSSProperties> = {
  sm: { padding: "7px 14px", fontSize: "11px", borderRadius: "var(--radius-md)" },
  md: { padding: "11px 18px", fontSize: "13px", borderRadius: "var(--radius-md)" },
  lg: { padding: "13px 24px", fontSize: "14px", borderRadius: "var(--radius-md)" },
};

const VARIANTS: Record<Variant, CSSProperties> = {
  primary: { background: "var(--violet)", color: "#fff", borderColor: "var(--violet)" },
  soft: { background: "var(--violet-dim)", color: "var(--violet)", borderColor: "var(--violet-border)" },
  outline: { background: "var(--bg2)", color: "var(--text2)", borderColor: "var(--border)" },
  ghost: { background: "transparent", color: "var(--violet)", borderColor: "transparent" },
};

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  disabled = false,
  type = "button",
  style,
  children,
  ...props
}: {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  const v = VARIANTS[variant];
  return (
    <button
      type={type}
      disabled={disabled}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px",
        fontFamily: "var(--font-sans)",
        fontWeight: 500,
        lineHeight: 1,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1,
        width: fullWidth ? "100%" : undefined,
        transition:
          "background var(--dur-fast), border-color var(--dur-fast), opacity var(--dur-fast)",
        border: "0.5px solid transparent",
        ...SIZES[size],
        ...v,
        ...style,
      }}
      onMouseEnter={(e) => {
        if (disabled) return;
        const el = e.currentTarget;
        if (variant === "primary") el.style.opacity = "0.9";
        if (variant === "soft") el.style.background = "rgba(138,90,74,.2)";
        if (variant === "outline") {
          el.style.borderColor = "var(--violet)";
          el.style.color = "var(--violet)";
        }
        if (variant === "ghost") el.style.background = "var(--violet-dim)";
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget;
        el.style.opacity = disabled ? "0.5" : "1";
        el.style.background = (v.background as string) ?? "transparent";
        el.style.borderColor = (v.borderColor as string) ?? "transparent";
        el.style.color = (v.color as string) ?? "inherit";
      }}
      {...props}
    >
      {children}
    </button>
  );
}
