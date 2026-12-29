"use client";

import { useEffect, useRef, useState } from "react";

export default function WeekNotes({
  initialNotes,
  onSave,
}: {
  // Null until the week's notes have loaded. Give each week its own `key` so
  // a pending save always belongs to the week it was typed in.
  initialNotes: string | null;
  onSave: (notes: string) => void;
}) {
  const [value, setValue] = useState(initialNotes ?? "");
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSave = useRef<(() => void) | null>(null);

  function save(next: string) {
    if (timeout.current) clearTimeout(timeout.current);
    pendingSave.current = null;
    onSave(next);
  }

  function scheduleSave(next: string) {
    if (timeout.current) clearTimeout(timeout.current);
    pendingSave.current = () => save(next);
    timeout.current = setTimeout(() => save(next), 800);
  }

  // Save, rather than drop, a pending edit when the week or view changes.
  useEffect(() => () => pendingSave.current?.(), []);

  return (
    <div className="rounded-[14px] border-[.5px] border-border2 bg-bg2 px-[18px] py-[14px]">
      <div className="mb-2 text-[10px] uppercase tracking-[.08em] text-text3">
        Week notes
      </div>
      <textarea
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          scheduleSave(e.target.value);
        }}
        onBlur={() => save(value)}
        disabled={initialNotes === null}
        placeholder="Add notes about your goals this week..."
        className="min-h-[52px] w-full resize-none border-none bg-transparent text-[12px] leading-[1.65] text-text2 outline-none placeholder:italic placeholder:text-text3"
      />
    </div>
  );
}
