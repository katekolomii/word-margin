import { Suspense } from "react";
import ResetPasswordForm from "../_components/ResetPasswordForm";

export const metadata = { title: "Choose a new password — LangSpace" };

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-bg text-[14px] text-text3">
          Loading…
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
