"use client";

import { useActionState } from "react";
import Link from "next/link";
import { requestPasswordReset, type AuthState } from "../_actions/auth";
import { CanvasRevealEffect } from "@/components/ui/sign-in-flow-1";

export default function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    requestPasswordReset,
    null,
  );

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-bg px-6">
      {/* Animated dot-matrix background (shared with the sign-in page) */}
      <div className="absolute inset-0 z-0">
        <CanvasRevealEffect />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(244,242,251,0.92)_0%,rgba(244,242,251,0.45)_42%,rgba(244,242,251,0)_75%)]" />
      </div>

      <div className="relative z-10 flex w-full max-w-[440px] flex-col items-center text-center">
        <Link
          href="/"
          className="absolute -top-24 font-serif text-[18px] tracking-[-.01em] text-text"
        >
          LangSpace
        </Link>

        <h1 className="font-serif text-[40px] leading-[1.05] tracking-[-.02em] text-text sm:text-[52px]">
          Reset your password
        </h1>
        <p className="mt-3 text-[17px] text-text2">
          Enter your email and we&apos;ll send you a reset link.
        </p>

        <form action={formAction} className="mt-8 flex w-full flex-col gap-3">
          <div className="relative">
            <input
              name="email"
              type="email"
              placeholder="you@email.com"
              autoComplete="email"
              required
              className="w-full rounded-full border-[.5px] border-border bg-bg2 px-5 py-3 pr-14 text-[14px] text-text outline-none transition-colors placeholder:text-text3 focus:border-violet"
            />
            <button
              type="submit"
              disabled={pending}
              aria-label="Send reset link"
              className="absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-full bg-violet text-white transition-transform hover:scale-105 active:scale-95 disabled:opacity-60"
            >
              {pending ? (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-4 w-4 animate-spin"
                  aria-hidden
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="9"
                    stroke="currentColor"
                    strokeWidth="2"
                    opacity="0.25"
                  />
                  <path
                    d="M21 12a9 9 0 0 0-9-9"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-4 w-4"
                  aria-hidden
                >
                  <path
                    d="M5 12h14M13 6l6 6-6 6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
          </div>

          {state?.error && (
            <div className="rounded-full border-[.5px] border-rose-line bg-rose-dim px-4 py-2 text-[12px] text-rose">
              {state.error}
            </div>
          )}
          {state?.message && (
            <div className="rounded-full border-[.5px] border-border2 bg-violet-dim px-4 py-2 text-[12px] text-violet">
              {state.message}
            </div>
          )}
        </form>

        <div className="mt-6 text-[13px] text-text3">
          Remembered it?{" "}
          <Link href="/login" className="text-violet hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
