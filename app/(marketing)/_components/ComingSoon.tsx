import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

/** Lightweight placeholder for marketing pages that aren't built yet. */
export default function ComingSoon({
  title,
  blurb,
}: {
  title: string;
  blurb?: string;
}) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-bg px-6 text-center">
      <Link
        href="/"
        className="absolute left-6 top-5 z-10"
      >
        <Logo />
      </Link>

      <div className="relative z-10 flex flex-col items-center">
        <span className="mb-5 rounded-md border-[.5px] border-violet-border bg-violet-dim px-4 py-1.5 text-[11px] uppercase tracking-[.14em] text-violet">
          Coming soon
        </span>

        <h1 className="font-serif font-semibold text-[48px] leading-[1.05] tracking-[-.02em] text-text sm:text-[64px]">
          {title}
        </h1>
        <p className="mt-4 max-w-md text-[16px] text-text2">
          {blurb ?? "We're putting this page together. Check back soon."}
        </p>

        <div className="mt-8 flex items-center gap-4 text-[13px]">
          <Link
            href="/login"
            className="rounded-full bg-violet px-5 py-2.5 font-medium text-white transition-opacity hover:opacity-90"
          >
            Back to sign in
          </Link>
          <Link
            href="/"
            className="text-text3 transition-colors hover:text-violet"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
