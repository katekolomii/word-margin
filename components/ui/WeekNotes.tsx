"use client";

import { useEffect, useRef, useState } from "react";

export default function WeekNotes({
  weekKey,
  initialNotes,
  onSave,
}: {
  // Changing weekKey resets the textarea to the new week's notes.
  weekKey: string;
  initialNotes: string;
  onSave: (notes: string) => void;
}) {
  const [value, setValue] = useState(initialNotes);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset when the week changes.
  useEffect(() => {
    setValue(initialNotes);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekKey]);

  // Clean up any pending debounce on unmount.
  useEffect(() => {
    return () => {
      if (timeout.current) clearTimeout(timeout.current);
    };
  }, []);

  function scheduleSave(next: string) {
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = setTimeout(() => onSave(next), 800);
  }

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
        onBlur={() => {
          if (timeout.current) clearTimeout(timeout.current);
          onSave(value);
        }}
        placeholder="Add notes about your goals this week..."
        className="min-h-[52px] w-full resize-none border-none bg-transparent text-[12px] leading-[1.65] text-text2 outline-none placeholder:italic placeholder:text-text3"
      />
    </div>
  );
}
