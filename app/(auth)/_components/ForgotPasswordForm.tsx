"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AuthMessage, AuthPage, NotebookPage, PillField } from "@/components/ui/AuthPage";
import { requestPasswordReset, type AuthState } from "../_actions/auth";

export default function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(requestPasswordReset, null);

  return (
    <AuthPage>
      <NotebookPage title="Reset your password" intro="Enter your email and we will send you a reset link.">
        <form action={formAction} className="flex flex-col gap-4">
          <PillField
            id="email"
            label="Email"
            name="email"
            type="email"
            placeholder="you@email.com"
            autoComplete="email"
            required
            submit="Send reset link"
            pending={pending}
          />
          <AuthMessage error={state?.error} message={state?.message} />
        </form>
        <SignInLink />
      </NotebookPage>
    </AuthPage>
  );
}

export function SignInLink() {
  return (
    <p className="mt-5 text-sm text-text2">
      Remembered it?{" "}
      <Link href="/login" className="rounded-sm font-bold text-rose hover:text-indigo">
        Sign in
      </Link>
    </p>
  );
}
