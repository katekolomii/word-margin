"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { deleteAccount, type DeleteAccountState } from "../_actions/account";
import { DELETE_CONFIRMATION } from "@/lib/account-rules";

const INPUT =
  "w-full rounded-[10px] border-[.5px] border-border bg-bg px-3 py-[10px] text-[14px] text-text outline-none transition-colors focus:border-rose";

/** Mounted only while open, so cancelling clears the inputs and any error. */
function ConfirmForm({
  email,
  onCancel,
}: {
  email: string | null;
  onCancel: () => void;
}) {
  const [state, formAction, pending] = useActionState<
    DeleteAccountState,
    FormData
  >(deleteAccount, null);
  const [confirmation, setConfirmation] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  // Otherwise the floating bottom nav can cover the fields when they appear.
  useEffect(() => {
    formRef.current?.scrollIntoView({ block: "center" });
  }, []);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4">
      {email && (
        <p className="break-words text-[12px] text-text2">
          You are deleting <strong className="text-text">{email}</strong>.
        </p>
      )}
      <div>
        <label
          htmlFor="delete-password"
          className="mb-2 block text-[13px] text-text"
        >
          Your password
        </label>
        <input
          id="delete-password"
          name="password"
          type="password"
          autoComplete="current-password"
          autoFocus
          required
          className={INPUT}
        />
      </div>
      <div>
        <label
          htmlFor="delete-confirmation"
          className="mb-2 block text-[13px] text-text"
        >
          Type {DELETE_CONFIRMATION} to confirm
        </label>
        <input
          id="delete-confirmation"
          name="confirmation"
          type="text"
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          required
          className={INPUT}
        />
      </div>

      {state?.error && !pending && (
        <div
          role="alert"
          className="rounded-[8px] border-[.5px] border-rose-line bg-rose-dim px-3 py-2 text-[12px] text-rose"
        >
          {state.error}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={pending || confirmation.trim() !== DELETE_CONFIRMATION}
          className="rounded-[10px] bg-rose px-4 py-[10px] text-[13px] font-medium text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "Deleting…" : "Permanently delete account"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          className="rounded-[10px] border-[.5px] border-border px-4 py-[10px] text-[13px] text-text2 transition-colors duration-150 hover:text-text disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function DeleteAccountForm({ email }: { email: string | null }) {
  const [open, setOpen] = useState(false);

  return (
    <section
      aria-labelledby="delete-account-title"
      className="mt-6 rounded-[16px] border-[.5px] border-rose-line bg-bg2 p-6 shadow-card"
    >
      <h2 id="delete-account-title" className="mb-1 text-[14px] text-text">
        Delete account
      </h2>
      <p className="mb-4 text-[12px] leading-[1.6] text-text2">
        Permanently deletes your profile, saved words, planner, study history and
        sign-in. This can&apos;t be undone.
      </p>

      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-[10px] border-[.5px] border-rose-line px-4 py-[10px] text-[13px] font-medium text-rose transition-colors duration-150 hover:bg-rose-dim"
        >
          Delete my account…
        </button>
      ) : (
        <ConfirmForm email={email} onCancel={() => setOpen(false)} />
      )}
    </section>
  );
}
