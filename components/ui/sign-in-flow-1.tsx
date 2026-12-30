"use client";

import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import React, { useActionState, useState } from "react";
import { Logo } from "@/components/ui/Logo";
import { login, signup, type AuthState } from "@/app/(auth)/_actions/auth";
import { DEFAULT_LEVEL, LEVELS, type Level } from "@/lib/data/topics";
import { APP_NAME } from "@/lib/brand";

/* -------------------------------------------------------------------------- */
/*  Icons (inline so we don't pull in an icon dependency)                       */
/* -------------------------------------------------------------------------- */

const ArrowRight = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
    <path
      d="M5 12h14M13 6l6 6-6 6"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Spinner = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" className={cn("animate-spin", className)} aria-hidden>
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" opacity="0.25" />
    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/* -------------------------------------------------------------------------- */
/*  Top bar with a Login/Signup toggle                        */
/* -------------------------------------------------------------------------- */

function MiniNavbar({ mode }: { mode: "login" | "signup" }) {
  const pill = (active: boolean) =>
    cn(
      "rounded-md px-4 py-1.5 text-[13px] font-medium transition-colors",
      active
        ? "bg-violet text-white"
        : "text-text2 hover:bg-violet-dim hover:text-text",
    );

  return (
    <header className="absolute left-1/2 top-4 z-20 w-[calc(100%-1.5rem)] max-w-3xl -translate-x-1/2">
      <nav className="relative flex items-center justify-between rounded-md border border-border bg-bg2 px-3 py-2">
        <Link
          href="/"
          className="pl-2"
        >
          <Logo />
        </Link>

        <div className="flex items-center gap-1">
          <Link href="/login" className={pill(mode === "login")}>
            Login
          </Link>
          <Link href="/signup" className={pill(mode === "signup")}>
            Signup
          </Link>
        </div>
      </nav>
    </header>
  );
}

/* -------------------------------------------------------------------------- */
/*  Sign-in / sign-up flow, wired to the real Firebase auth server actions      */
/* -------------------------------------------------------------------------- */

const stepVariants = {
  initial: { opacity: 0, x: 24 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -24 },
};

const inputClass =
  "w-full rounded-md border border-field bg-bg2 px-5 py-3 text-[14px] text-text outline-none transition-colors placeholder:text-text3 focus:border-violet";

export default function SignInPage({
  mode,
  passwordResetComplete = false,
}: {
  mode: "login" | "signup";
  passwordResetComplete?: boolean;
}) {
  const isLogin = mode === "login";
  const action = isLogin ? login : signup;
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    action,
    null,
  );

  const [step, setStep] = useState<"identity" | "secret">("identity");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [level, setLevel] = useState<Level>(DEFAULT_LEVEL);

  function next(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setStep("secret");
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-bg px-6">

      <MiniNavbar mode={mode} />

      {/* Centered hero + flow */}
      <div className="relative z-10 flex w-full max-w-[440px] flex-col items-center text-center">
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="font-serif font-semibold text-[44px] leading-[1.05] tracking-[-.02em] text-text sm:text-[56px]"
        >
          {isLogin ? "Welcome back" : `Welcome to ${APP_NAME}`}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05, ease: "easeOut" }}
          className="mt-3 text-[18px] text-text2"
        >
          {isLogin
            ? "Sign in to continue learning"
            : "Create your account to start"}
        </motion.p>

        <div className="mt-9 w-full">
          <AnimatePresence mode="wait">
            {step === "identity" ? (
              <motion.form
                key="identity"
                variants={stepVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{ duration: 0.3, ease: "easeOut" }}
                onSubmit={next}
                className="flex flex-col gap-3"
              >
                {!isLogin && (
                  <input
                    type="text"
                    placeholder="Your name"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={inputClass}
                  />
                )}
                <div className="relative">
                  <input
                    type="email"
                    placeholder="you@email.com"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={cn(inputClass, "pr-14")}
                  />
                  <button
                    type="submit"
                    aria-label="Continue"
                    className="absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-md bg-violet text-white transition-transform hover:scale-105 active:scale-95"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
                {isLogin && (
                  <Link
                    href="/forgot-password"
                    className="text-left text-[12px] text-text3 transition-colors hover:text-violet"
                  >
                    Forgot password?
                  </Link>
                )}
              </motion.form>
            ) : (
              <motion.form
                key="secret"
                variants={stepVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{ duration: 0.3, ease: "easeOut" }}
                action={formAction}
                className="flex flex-col gap-3"
              >
                {/* Carry the step-1 values through with the form submit */}
                <input type="hidden" name="email" value={email} />
                {!isLogin && (
                  <>
                    <input type="hidden" name="name" value={name} />
                    <input type="hidden" name="level" value={level} />
                  </>
                )}
                <div className="text-[13px] text-text3">
                  {email}{" "}
                  <button
                    type="button"
                    onClick={() => setStep("identity")}
                    className="text-violet underline-offset-2 hover:underline"
                  >
                    change
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="password"
                    name="password"
                    placeholder={isLogin ? "Password" : "Create a password"}
                    autoComplete={isLogin ? "current-password" : "new-password"}
                    required
                    autoFocus
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={cn(inputClass, "pr-14")}
                  />
                  <button
                    type="submit"
                    disabled={pending}
                    aria-label={isLogin ? "Sign in" : "Create account"}
                    className="absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-md bg-violet text-white transition-transform hover:scale-105 active:scale-95 disabled:opacity-60"
                  >
                    {pending ? (
                      <Spinner className="h-4 w-4" />
                    ) : (
                      <ArrowRight className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {!isLogin && (
                  <div className="mt-1 text-left">
                    <div className="mb-2 text-[11px] uppercase tracking-[.1em] text-text3">
                      Your level
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {LEVELS.map((l) => (
                        <button
                          key={l}
                          type="button"
                          onClick={() => setLevel(l)}
                          aria-pressed={level === l}
                          className={cn(
                            "rounded-md border-[.5px] px-1 py-[7px] text-[12px] transition-colors",
                            level === l
                              ? "border-violet-border bg-violet text-white"
                              : "border-border2 bg-bg2 text-text3 hover:text-text2",
                          )}
                        >
                          {l}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {isLogin && (
                  <Link
                    href="/forgot-password"
                    className="text-left text-[12px] text-text3 transition-colors hover:text-violet"
                  >
                    Forgot password?
                  </Link>
                )}
              </motion.form>
            )}
          </AnimatePresence>

          {passwordResetComplete && (
            <div className="mt-3 rounded-md border-[.5px] border-border2 bg-violet-dim px-4 py-2 text-[12px] text-violet">
              Password updated. Sign in with your new password.
            </div>
          )}
          {state?.error && (
            <div className="mt-3 rounded-md border border-error-border bg-error-dim px-4 py-2 text-[12px] text-error">
              {state.error}
            </div>
          )}
          {state?.message && (
            <div className="mt-3 rounded-md border-[.5px] border-border2 bg-violet-dim px-4 py-2 text-[12px] text-violet">
              {state.message}
            </div>
          )}

          <div className="mt-6 text-[13px] text-text3">
            {isLogin ? (
              <>
                New here?{" "}
                <Link href="/signup" className="text-violet hover:underline">
                  Create an account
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
      </div>
    </div>
  );
}
