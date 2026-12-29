"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  checkPasswordResetCode,
  resetPasswordFromCode,
  type AuthState,
} from "../_actions/auth";
import { CanvasRevealEffect } from "@/components/ui/sign-in-flow-1";

export default function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const oobCode = searchParams.get("oobCode") ?? "";
  const mode = searchParams.get("mode");
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    resetPasswordFromCode,
    null,
  );
  const invalidLinkError = !oobCode
    ? "This reset link is missing a code. Request a new one."
    : mode && mode !== "resetPassword"
      ? "This link is not a password reset link."
      : null;

  const [email, setEmail] = useState<string | null>(null);
  const [asyncError, setAsyncError] = useState<string | null>(null);
  const [checking, setChecking] = useState(Boolean(oobCode) && !invalidLinkError);
  const linkError = invalidLinkError ?? asyncError;

  useEffect(() => {
    if (invalidLinkError) return;

    let cancelled = false;
    checkPasswordResetCode(oobCode).then((result) => {
      if (cancelled) return;
      if (result.error) {
        setAsyncError(result.error);
        setEmail(null);
      } else {
        setEmail(result.email ?? null);
        setAsyncError(null);
      }
      setChecking(false);
    });

    return () => {
      cancelled = true;
    };
  }, [oobCode, invalidLinkError]);

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-bg px-6">
      <div className="absolute inset-0 z-0">
        <CanvasRevealEffect />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(250,246,236,0.92)_0%,rgba(250,246,236,0.45)_42%,rgba(250,246,236,0)_75%)]" />
      </div>

      <div className="relative z-10 flex w-full max-w-[440px] flex-col items-center text-center">
        <Link
          href="/"
          className="absolute -top-24 font-serif text-[18px] tracking-[-.01em] text-text"
        >
          LangSpace
        </Link>

        <h1 className="font-serif text-[40px] leading-[1.05] tracking-[-.02em] text-text sm:text-[52px]">
          Choose a new password
        </h1>
        <p className="mt-3 text-[17px] text-text2">
          {email
            ? `Set a new password for ${email}.`
            : "Enter a new password for your account."}
        </p>

        {checking && !invalidLinkError ? (
          <p className="mt-8 text-[14px] text-text3">Checking your reset link…</p>
        ) : linkError ? (
          <div className="mt-8 flex w-full flex-col gap-4">
            <div className="rounded-full border-[.5px] border-rose-line bg-rose-dim px-4 py-2 text-[12px] text-rose">
              {linkError}
            </div>
            <Link
              href="/forgot-password"
              className="text-[13px] text-violet hover:underline"
            >
              Request a new reset link
            </Link>
          </div>
        ) : (
          <form action={formAction} className="mt-8 flex w-full flex-col gap-3">
            <input type="hidden" name="oobCode" value={oobCode} />
            <input
              name="password"
              type="password"
              placeholder="New password"
              autoComplete="new-password"
              required
              minLength={6}
              className="w-full rounded-full border-[.5px] border-border bg-bg2 px-5 py-3 text-[14px] text-text outline-none transition-colors placeholder:text-text3 focus:border-violet"
            />
            <input
              name="confirm"
              type="password"
              placeholder="Confirm new password"
              autoComplete="new-password"
              required
              minLength={6}
              className="w-full rounded-full border-[.5px] border-border bg-bg2 px-5 py-3 text-[14px] text-text outline-none transition-colors placeholder:text-text3 focus:border-violet"
            />
            <button
              type="submit"
              disabled={pending}
              className="rounded-full bg-violet px-5 py-3 text-[14px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {pending ? "Updating password…" : "Update password"}
            </button>

            {state?.error && (
              <div className="rounded-full border-[.5px] border-rose-line bg-rose-dim px-4 py-2 text-[12px] text-rose">
                {state.error}
              </div>
            )}
          </form>
        )}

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
