"use client";

import { useActionState } from "react";
import Link from "next/link";
import { requestPasswordReset, type AuthState } from "../_actions/auth";

export default function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    requestPasswordReset,
    null,
  );

  return (
    <div className="w-full max-w-[380px] rounded-[20px] border-[.5px] border-border bg-bg2 p-8 shadow-card">
      <div className="mb-1 font-serif text-[26px] tracking-[-.01em] text-text">
        LangSpace
      </div>
      <div className="mb-6 text-[12px] uppercase tracking-[.1em] text-text3">
        Reset your password
      </div>

      <form action={formAction} className="flex flex-col gap-[10px]">
        <input
          name="email"
          type="email"
          placeholder="Email"
          autoComplete="email"
          required
          className="rounded-[10px] border-[.5px] border-border2 bg-bg px-3 py-[10px] text-[13px] text-text outline-none placeholder:text-text3 focus:border-border"
        />

        {state?.error && (
          <div className="rounded-[8px] border-[.5px] border-rose-line bg-rose-dim px-3 py-2 text-[11px] text-rose">
            {state.error}
          </div>
        )}
        {state?.message && (
          <div className="rounded-[8px] border-[.5px] border-border2 bg-violet-dim px-3 py-2 text-[11px] text-violet">
            {state.message}
          </div>
        )}

        <button
          type="submit"
          disabled={pending}
          className="mt-1 rounded-[10px] bg-violet px-4 py-[11px] text-[13px] font-medium text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "Sending…" : "Send reset link"}
        </button>
      </form>

      <div className="mt-5 text-center text-[12px] text-text3">
        Remembered it?{" "}
        <Link href="/login" className="text-violet hover:underline">
          Sign in
        </Link>
      </div>
    </div>
  );
}
