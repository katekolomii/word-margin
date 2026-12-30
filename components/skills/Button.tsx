import type { ButtonHTMLAttributes, ComponentProps } from "react";
import Link from "next/link";

/**
 * LangSpace button. Styles live in globals.css (`.btn`).
 *  • primary  — solid burgundy; one per view
 *  • soft     — burgundy on a pale tint
 *  • outline  — white with a visible border
 *  • ghost    — text only
 */
type Variant = "primary" | "soft" | "outline" | "ghost";
type Size = "sm" | "md";

function buttonClass(variant: Variant, size: Size, extra?: string) {
  return ["btn", `btn-${variant}`, size === "sm" ? "btn-sm" : "", extra ?? ""]
    .filter(Boolean)
    .join(" ");
}

export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  className,
  ...props
}: {
  variant?: Variant;
  size?: Size;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}

/** The same button for navigation: it renders a link. */
export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  ...props
}: {
  variant?: Variant;
  size?: Size;
} & ComponentProps<typeof Link>) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}
