import type { InputHTMLAttributes, ReactNode } from "react";
import Link from "next/link";
import { Icon } from "@/components/skills/Icon";
import { Notice } from "@/components/ui/Notice";
import { Logo } from "@/components/ui/Logo";
import { APP_NAME } from "@/lib/brand";

/** The frame of the login, signup and password pages: still dots and the top bar. */
export function AuthPage({ current, children }: { current?: "login" | "signup"; children: ReactNode }) {
  const link = (active: boolean) =>
    `flex min-h-10 items-center rounded-full px-4 text-sm font-bold transition-colors duration-150 ${
      active ? "bg-rose text-white" : "text-text2 hover:bg-rose-dim hover:text-text"
    }`;
  return (
    <div className="dot-page flex min-h-dvh flex-col items-center px-3 pb-8 pt-4 sm:px-6">
      <header className="w-full max-w-[560px]">
        <nav
          aria-label="Main"
          className="flex items-center justify-between rounded-full border border-border bg-bg2 py-1 pl-5 pr-1"
        >
          <Link href="/" className="rounded-sm">
            <Logo />
          </Link>
          <span className="flex gap-1">
            <Link href="/login" aria-current={current === "login" ? "page" : undefined} className={link(current === "login")}>
              Login
            </Link>
            <Link href="/signup" aria-current={current === "signup" ? "page" : undefined} className={link(current === "signup")}>
              Signup
            </Link>
          </span>
        </nav>
      </header>
      <main className="flex w-full max-w-[560px] flex-1 flex-col justify-center py-8">{children}</main>
      <Link href="/about" className="rounded-full bg-bg px-4 py-2 text-sm text-text2 hover:text-rose">
        About {APP_NAME}
      </Link>
    </div>
  );
}

/** One page of the notebook: a title, a sentence and a form beside the margin rule. */
export function NotebookPage({ title, intro, children }: { title: string; intro: ReactNode; children: ReactNode }) {
  return (
    <div className="notebook-page">
      <h1 className="font-serif text-[32px] font-semibold leading-[1.15] text-text sm:text-[40px]">{title}</h1>
      <p className="mt-3 text-base text-text2">{intro}</p>
      <div className="mt-8">{children}</div>
    </div>
  );
}

/** A fully rounded field. With `submit`, the form's round button sits inside it. */
export function PillField({
  label,
  id,
  submit,
  pending,
  ...props
}: {
  label: string;
  id: string;
  /** What the button does, for screen readers. */
  submit?: string;
  pending?: boolean;
} & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-bold text-text">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          className={`block min-h-12 w-full rounded-full border border-field bg-bg2 pl-5 text-base text-text placeholder:text-text3 ${
            submit ? "pr-14" : "pr-5"
          }`}
          {...props}
        />
        {submit && (
          <button
            type="submit"
            disabled={pending}
            aria-label={submit}
            className="absolute right-1 top-1 flex size-10 items-center justify-center rounded-full bg-rose text-white transition-colors duration-150 hover:bg-indigo disabled:opacity-60"
          >
            {pending ? (
              <span className="ls-spin size-4 rounded-full border-2 border-white/40 border-t-white" />
            ) : (
              <Icon name="chevronRight" size={18} />
            )}
          </button>
        )}
      </div>
    </div>
  );
}

/** What the server answered. */
export function AuthMessage({ error, message }: { error?: string | null; message?: string | null }) {
  if (error) return <Notice tone="error">{error}</Notice>;
  return message ? <Notice tone="info">{message}</Notice> : null;
}
