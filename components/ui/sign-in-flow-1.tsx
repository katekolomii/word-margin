"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { login, signup, type AuthState } from "@/app/(auth)/_actions/auth";
import { AuthMessage, AuthPage, NotebookPage, PillField } from "@/components/ui/AuthPage";
import { ChoiceGroup } from "@/components/ui/ChoiceGroup";
import { PageTurn, usePageTurn } from "@/components/ui/PageTurn";
import { APP_NAME } from "@/lib/brand";
import { DEFAULT_LEVEL, LEVELS, type Level } from "@/lib/data/topics";

const TEXT_LINK = "rounded-sm font-bold text-rose hover:text-indigo";

/**
 * Login and signup: the email page of a notebook, which turns to the password
 * page. Submits to the Firebase auth server actions.
 */
export default function SignInPage({
  mode,
  passwordResetComplete = false,
}: {
  mode: "login" | "signup";
  passwordResetComplete?: boolean;
}) {
  const isLogin = mode === "login";
  const [state, formAction, pending] = useActionState<AuthState, FormData>(isLogin ? login : signup, null);

  const [step, setStep] = useState<"identity" | "secret">("identity");
  const { turning, turn, onTurned } = usePageTurn();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [level, setLevel] = useState<Level>(DEFAULT_LEVEL);

  const title = isLogin ? "Welcome back" : `Welcome to ${APP_NAME}`;
  const intro = isLogin ? "Sign in to continue learning" : "Create your account to start";

  const footer = (
    <div className="mt-5 flex flex-col gap-4 text-sm text-text2">
      {isLogin && (
        <Link href="/forgot-password" className="self-start rounded-sm hover:text-rose">
          Forgot password?
        </Link>
      )}
      <AuthMessage
        error={state?.error}
        message={state?.message ?? (passwordResetComplete ? "Password updated. Sign in with your new password." : null)}
      />
      <p>
        {isLogin ? "New here? " : "Already have an account? "}
        <Link href={isLogin ? "/signup" : "/login"} className={TEXT_LINK}>
          {isLogin ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </div>
  );

  const identity = (
    <NotebookPage title={title} intro={intro}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!email) return;
          turn();
          setStep("secret");
        }}
        className="flex flex-col gap-4"
      >
        {!isLogin && (
          <PillField
            id="name"
            label="Name"
            type="text"
            placeholder="Your name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}
        <PillField
          id="email"
          label="Email"
          type="email"
          placeholder="you@email.com"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          submit="Continue"
        />
      </form>
      {footer}
    </NotebookPage>
  );

  const secret = (
    <NotebookPage
      title={title}
      intro={
        <>
          <span className="break-all">{email}</span>{" "}
          <button type="button" onClick={() => setStep("identity")} className={TEXT_LINK}>
            Change
          </button>
        </>
      }
    >
      <form action={formAction} className="flex flex-col gap-4">
        {/* Carry the first page's values through with the form submit */}
        <input type="hidden" name="email" value={email} />
        {!isLogin && (
          <>
            <input type="hidden" name="name" value={name} />
            <input type="hidden" name="level" value={level} />
            <div>
              <p className="mb-2 text-sm font-bold text-text">Your level</p>
              <ChoiceGroup
                label="Your level"
                options={LEVELS.map((l) => ({ value: l, label: l }))}
                value={level}
                onChange={setLevel}
              />
            </div>
          </>
        )}
        <PillField
          id="password"
          label="Password"
          type="password"
          name="password"
          placeholder={isLogin ? "Password" : "Create a password"}
          autoComplete={isLogin ? "current-password" : "new-password"}
          required
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          submit={isLogin ? "Sign in" : "Create account"}
          pending={pending}
        />
      </form>
      {footer}
    </NotebookPage>
  );

  return (
    <AuthPage current={mode}>
      <PageTurn turning={turning} leaf={identity} onTurned={onTurned}>
        {step === "identity" ? identity : secret}
      </PageTurn>
    </AuthPage>
  );
}
