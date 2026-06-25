"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { login, signup, type AuthState } from "../_actions/auth";
import { LEVELS, DEFAULT_LEVEL, type Level } from "@/lib/data/topics";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const action = mode === "login" ? login : signup;
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    action,
    null,
  );
  const [level, setLevel] = useState<Level>(DEFAULT_LEVEL);

  const isLogin = mode === "login";

  return (
    <div className="w-full max-w-[380px] rounded-[20px] border-[.5px] border-border bg-bg2 p-8 shadow-card">
      <div className="mb-1 font-serif text-[26px] tracking-[-.01em] text-text">
        LangSpace
      </div>
      <div className="mb-6 text-[12px] uppercase tracking-[.1em] text-text3">
        {isLogin ? "Welcome back" : "Create your account"}
      </div>

      <form action={formAction} className="flex flex-col gap-[10px]">
        {!isLogin && (
          <input
            name="name"
            type="text"
            placeholder="Name"
            autoComplete="name"
            className="rounded-[10px] border-[.5px] border-border2 bg-bg px-3 py-[10px] text-[13px] text-text outline-none placeholder:text-text3 focus:border-border"
          />
        )}
        <input
          name="email"
          type="email"
          placeholder="Email"
          autoComplete="email"
          required
          className="rounded-[10px] border-[.5px] border-border2 bg-bg px-3 py-[10px] text-[13px] text-text outline-none placeholder:text-text3 focus:border-border"
        />
        <input
          name="password"
          type="password"
          placeholder="Password"
          autoComplete={isLogin ? "current-password" : "new-password"}
          required
          className="rounded-[10px] border-[.5px] border-border2 bg-bg px-3 py-[10px] text-[13px] text-text outline-none placeholder:text-text3 focus:border-border"
        />

        {isLogin && (
          <div className="-mt-[2px] text-right">
            <Link
              href="/forgot-password"
              className="text-[11px] text-text3 hover:text-violet hover:underline"
            >
              Forgot password?
            </Link>
          </div>
        )}

        {!isLogin && (
          <div className="mt-1">
            <div className="mb-2 text-[11px] uppercase tracking-[.1em] text-text3">
              Your level
            </div>
            <input type="hidden" name="level" value={level} />
            <div className="grid grid-cols-5 gap-1">
              {LEVELS.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLevel(l)}
                  aria-pressed={level === l}
                  className={[
                    "rounded-[8px] border-[.5px] px-1 py-[7px] text-[12px] transition-colors duration-150",
                    level === l
                      ? "border-violet-border bg-violet-dim text-violet"
                      : "border-border2 bg-bg text-text3 hover:text-text2",
                  ].join(" ")}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        )}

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
          {pending
            ? isLogin
              ? "Signing in…"
              : "Creating account…"
            : isLogin
              ? "Sign in"
              : "Create account"}
        </button>
      </form>

      <div className="mt-5 text-center text-[12px] text-text3">
        {isLogin ? (
          <>
            No account?{" "}
            <Link href="/signup" className="text-violet hover:underline">
              Sign up
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/login" className="text-violet hover:underline">
              Sign in
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
