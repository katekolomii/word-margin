"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { FlashcardIcon } from "./icons";
import type { VocabStatus, VocabWord } from "@/lib/vocab";
import { addWord, setWordStatus, deleteWord } from "../_actions/vocab";

const badgeLabel: Record<VocabStatus, string> = {
  mastered: "mastered",
  new: "new",
  reviewing: "reviewing",
};

const badgeClass: Record<VocabStatus, string> = {
  mastered: "bg-violet-dim text-violet",
  new: "bg-rose-dim text-rose",
  reviewing: "bg-cobalt-dim text-cobalt",
};

type Filter = "all" | "new" | "reviewing" | "mastered" | "B2";

const filters: Filter[] = ["all", "new", "reviewing", "mastered", "B2"];

/** Clicking a status badge advances new → reviewing → mastered → new. */
const STATUS_CYCLE: VocabStatus[] = ["new", "reviewing", "mastered"];
function nextStatus(s: VocabStatus): VocabStatus {
  return STATUS_CYCLE[(STATUS_CYCLE.indexOf(s) + 1) % STATUS_CYCLE.length];
}

const POS_OPTIONS = ["noun", "verb", "adjective", "adverb"];

export default function VocabBrowser({
  words,
  total,
  source,
  variant = "section",
}: {
  words: VocabWord[];
  total: number;
  source: "firestore" | "fallback";
  variant?: "section" | "page";
}) {
  const [active, setActive] = useState<Filter>("all");
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // New-word form fields.
  const [word, setWord] = useState("");
  const [pos, setPos] = useState(POS_OPTIONS[0]);
  const [definition, setDefinition] = useState("");
  const [status, setStatus] = useState<VocabStatus>("new");

  // "all" shows everything; "B2" narrows by CEFR level; the rest by status.
  const visible =
    active === "all"
      ? words
      : active === "B2"
        ? words.filter((w) => w.level === "B2")
        : words.filter((w) => w.status === active);

  function resetForm() {
    setWord("");
    setPos(POS_OPTIONS[0]);
    setDefinition("");
    setStatus("new");
  }

  function handleAdd() {
    setNotice(null);
    startTransition(async () => {
      const res = await addWord({ word, pos, definition, status });
      if (res.ok) {
        resetForm();
        setAdding(false);
      } else {
        setNotice(res.error ?? "Could not save word.");
      }
    });
  }

  function handleCycleStatus(w: VocabWord) {
    setNotice(null);
    startTransition(async () => {
      const res = await setWordStatus(w.id, nextStatus(w.status));
      if (!res.ok) setNotice(res.error ?? "Could not update word.");
    });
  }

  function handleDelete(w: VocabWord) {
    setNotice(null);
    startTransition(async () => {
      const res = await deleteWord(w.id);
      if (!res.ok) setNotice(res.error ?? "Could not delete word.");
    });
  }

  return (
    <div className="anim-d5">
      <div className="mb-[14px] flex items-center justify-between">
        <div className="font-serif text-[20px] font-normal text-text">My vocabulary</div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setNotice(null);
              setAdding((v) => !v);
            }}
            className="rounded-[20px] border-[.5px] border-border px-3 py-1 text-[12px] font-medium text-violet transition-colors duration-150 hover:bg-violet-dim"
          >
            {adding ? "Cancel" : "+ Add word"}
          </button>
          {variant === "section" && (
            <Link
              href="/words"
              className="rounded-[20px] border-[.5px] border-border px-3 py-1 text-[12px] font-medium text-violet transition-colors duration-150 hover:bg-violet-dim"
            >
              see all {total} →
            </Link>
          )}
        </div>
      </div>

      {notice && (
        <div className="mb-[14px] rounded-[10px] border-[.5px] border-rose-line bg-rose-dim px-3 py-2 text-[11px] text-rose">
          {notice}
        </div>
      )}

      {adding && (
        <div className="mb-[14px] rounded-[13px] border-[.5px] border-border bg-bg2 p-[14px]">
          <div className="mb-[10px] grid grid-cols-[1fr_140px] gap-[10px]">
            <input
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="word"
              className="rounded-[8px] border-[.5px] border-border2 bg-bg px-3 py-2 text-[13px] text-text outline-none placeholder:text-text3 focus:border-border"
            />
            <select
              value={pos}
              onChange={(e) => setPos(e.target.value)}
              className="rounded-[8px] border-[.5px] border-border2 bg-bg px-3 py-2 text-[13px] text-text outline-none focus:border-border"
            >
              {POS_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <input
            value={definition}
            onChange={(e) => setDefinition(e.target.value)}
            placeholder="definition"
            className="mb-[10px] w-full rounded-[8px] border-[.5px] border-border2 bg-bg px-3 py-2 text-[13px] text-text outline-none placeholder:text-text3 focus:border-border"
          />
          <div className="flex items-center justify-between gap-2">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as VocabStatus)}
              className="rounded-[8px] border-[.5px] border-border2 bg-bg px-3 py-2 text-[13px] text-text outline-none focus:border-border"
            >
              <option value="new">new</option>
              <option value="reviewing">reviewing</option>
              <option value="mastered">mastered</option>
            </select>
            <button
              type="button"
              onClick={handleAdd}
              disabled={pending}
              className="rounded-[8px] border-[.5px] border-[rgba(123,110,200,.45)] bg-violet-dim px-5 py-2 text-[13px] text-violet transition-colors duration-150 hover:bg-[rgba(123,110,200,.2)] disabled:opacity-50"
            >
              {pending ? "Saving…" : "Save word"}
            </button>
          </div>
        </div>
      )}

      <div className="mb-[14px] flex gap-[7px]">
        {filters.map((f) => {
          const on = active === f;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setActive(f)}
              className={[
                "cursor-pointer rounded-[20px] border-[.5px] px-3 py-1 text-[11px] transition-all duration-150",
                on
                  ? "border-[rgba(91,79,181,.4)] bg-violet-dim text-violet"
                  : "border-border2 bg-transparent text-text2 hover:bg-bg3",
              ].join(" ")}
            >
              {f}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-[13px] border-[.5px] border-border2 bg-bg2 px-4 py-8 text-center text-[12px] text-text3">
          No words in this filter yet.
        </div>
      ) : (
        <div
          className={[
            "grid grid-cols-4 gap-[10px] transition-opacity duration-150",
            pending ? "opacity-60" : "",
          ].join(" ")}
        >
          {visible.map((w) => (
            <div
              key={w.id}
              className={[
                "group relative rounded-[13px] border-[.5px] bg-bg2 p-[14px] transition duration-150 hover:-translate-y-[2px] hover:border-border hover:bg-bg3",
                w.status === "mastered" ? "border-[rgba(123,110,200,.35)]" : "border-border2",
              ].join(" ")}
            >
              <button
                type="button"
                onClick={() => handleDelete(w)}
                disabled={pending}
                aria-label={`Delete ${w.word}`}
                title="Delete word"
                className="absolute right-[8px] top-[8px] flex size-5 items-center justify-center rounded-full text-[14px] leading-none text-text3 opacity-0 transition-opacity duration-150 hover:bg-rose-dim hover:text-rose group-hover:opacity-100"
              >
                ×
              </button>
              <button
                type="button"
                onClick={() => handleCycleStatus(w)}
                disabled={pending}
                title="Click to change status"
                className={`mb-[7px] inline-block cursor-pointer rounded-[6px] px-[6px] py-[2px] text-[9px] transition-colors duration-150 hover:brightness-95 ${badgeClass[w.status]}`}
              >
                {badgeLabel[w.status]}
              </button>
              <div className="mb-px font-serif text-[15px] font-normal text-text">{w.word}</div>
              <div className="mb-[6px] text-[9px] uppercase tracking-[.06em] text-text3">{w.pos}</div>
              <div className="text-[11px] leading-[1.5] text-text2">{w.def}</div>
            </div>
          ))}
        </div>
      )}

      {source === "fallback" && (
        <div className="mt-[10px] text-[10px] text-text3">
          Showing demo data — connect Firebase and sign in to save changes.
        </div>
      )}

      <Link
        href="/review"
        className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] border-[.5px] border-[rgba(123,110,200,.45)] bg-violet-dim px-6 py-[11px] text-[13px] text-[#c4bef0] transition-colors duration-150 hover:bg-[rgba(123,110,200,.28)] [&_svg]:size-4"
      >
        <FlashcardIcon />
        Start flashcard review
      </Link>
    </div>
  );
}
