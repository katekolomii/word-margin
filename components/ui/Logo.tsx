import { APP_NAME, LOGO_TEXT } from "@/lib/brand";

/** The product name with a page's margin rule through it. Text comes from lib/brand.ts. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`logo ${className}`} role="img" aria-label={APP_NAME}>
      {LOGO_TEXT[0]}
      <i />
      {LOGO_TEXT[1]}
    </span>
  );
}
