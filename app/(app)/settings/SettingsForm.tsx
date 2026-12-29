"use client";

import { useActionState, useState } from "react";
import { updateLevel, type ProfileState } from "../_actions/profile";
import { LEVELS, type Level } from "@/lib/data/topics";

export default function SettingsForm({ initialLevel }: { initialLevel: Level }) {
  const [state, formAction, pending] = useActionState<ProfileState, FormData>(
    updateLevel,
    null,
  );
  const [level, setLevel] = useState<Level>(initialLevel);
  const dirty = level !== initialLevel;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="level" value={level} />
      <div>
        <div className="mb-1 text-[14px] text-text">Proficiency level</div>
        <div className="mb-3 text-[12px] text-text3">
          Sets your topics in Writing and Speaking, and your starting level in Reading and
          Listening.
        </div>
        <div className="grid grid-cols-5 gap-[6px]">
          {LEVELS.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLevel(l)}
              aria-pressed={level === l}
              className={[
                "rounded-[10px] border-[.5px] px-2 py-[10px] text-[13px] transition-colors duration-150",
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

      {state?.error && (
        <div className="rounded-[8px] border-[.5px] border-rose-line bg-rose-dim px-3 py-2 text-[11px] text-rose">
          {state.error}
        </div>
      )}
      {state?.message && !dirty && (
        <div className="rounded-[8px] border-[.5px] border-border2 bg-violet-dim px-3 py-2 text-[11px] text-violet">
          {state.message}
        </div>
      )}

      <button
        type="submit"
        disabled={pending || !dirty}
        className="self-start rounded-[10px] bg-violet px-4 py-[10px] text-[13px] font-medium text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
      >
        {pending ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}
