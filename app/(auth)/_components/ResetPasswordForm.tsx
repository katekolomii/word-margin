"use client";

import { useActionState, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  checkPasswordResetCode,
  resetPasswordFromCode,
  type AuthState,
} from "../_actions/auth";
import { Button, ButtonLink } from "@/components/skills/Button";
import { AuthMessage, AuthPage, NotebookPage, PillField } from "@/components/ui/AuthPage";
import { SignInLink } from "./ForgotPasswordForm";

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
    <AuthPage>
      <NotebookPage
        title="Choose a new password"
        intro={email ? `Set a new password for ${email}.` : "Enter a new password for your account."}
      >
        {checking && !invalidLinkError ? (
          <p className="text-base text-text2">Checking your reset link…</p>
        ) : linkError ? (
          <div className="flex flex-col items-start gap-4">
            <AuthMessage error={linkError} />
            <ButtonLink href="/forgot-password">Request a new link</ButtonLink>
          </div>
        ) : (
          <form action={formAction} className="flex flex-col gap-4">
            <input type="hidden" name="oobCode" value={oobCode} />
            <PillField
              id="password"
              label="New password"
              name="password"
              type="password"
              placeholder="New password"
              autoComplete="new-password"
              required
              minLength={6}
            />
            <PillField
              id="confirm"
              label="Confirm new password"
              name="confirm"
              type="password"
              placeholder="Confirm new password"
              autoComplete="new-password"
              required
              minLength={6}
            />
            <Button type="submit" className="self-start" disabled={pending}>
              {pending ? "Updating password…" : "Update password"}
            </Button>
            <AuthMessage error={state?.error} />
          </form>
        )}
        <SignInLink />
      </NotebookPage>
    </AuthPage>
  );
}
