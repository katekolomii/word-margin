"use client";

import { useActionState, useState } from "react";
import { updateName, type ProfileState } from "../_actions/profile";
import { NAME_MAX_LENGTH, parseName } from "@/lib/account-rules";
import { APP_NAME } from "@/lib/brand";

export default function NameForm({ initialName }: { initialName: string }) {
  const [state, formAction, pending] = useActionState<ProfileState, FormData>(
    updateName,
    null,
  );
  const [name, setName] = useState(initialName);
  const dirty = parseName(name).name !== initialName;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div>
        <label htmlFor="settings-name" className="mb-1 block text-[14px] text-text">
          Name
        </label>
        <div id="settings-name-hint" className="mb-3 text-[12px] text-text3">
          How {APP_NAME} greets you. Up to {NAME_MAX_LENGTH} characters.
        </div>
        <input
          id="settings-name"
          name="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={NAME_MAX_LENGTH}
          autoComplete="name"
          required
          aria-describedby="settings-name-hint"
          className="w-full rounded-[10px] border-[.5px] border-border bg-bg px-3 py-[10px] text-[14px] text-text outline-none transition-colors focus:border-violet"
        />
      </div>

      {state?.error && (
        <div
          role="alert"
          className="rounded-[8px] border-[.5px] border-rose-line bg-rose-dim px-3 py-2 text-[11px] text-rose"
        >
          {state.error}
        </div>
      )}
      {state?.message && !dirty && (
        <div
          role="status"
          className="rounded-[8px] border-[.5px] border-border2 bg-violet-dim px-3 py-2 text-[11px] text-violet"
        >
          {state.message}
        </div>
      )}

      <button
        type="submit"
        disabled={pending || !dirty}
        className="self-start rounded-[10px] bg-violet px-4 py-[10px] text-[13px] font-medium text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
      >
        {pending ? "Saving…" : "Save name"}
      </button>
    </form>
  );
}
