"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { FlashcardIcon } from "./icons";
import type { VocabStatus, VocabWord } from "@/lib/vocab";
import {
  addWord,
  addVocabCategory,
  deleteVocabCategory,
  setWordStatus,
  setWordTags,
  deleteWord,
} from "../_actions/vocab";

/** Parse a comma-separated category string into clean tags. */
function parseTags(input: string): string[] {
  return Array.from(
    new Set(
      input
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  );
}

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
  categories = [],
  variant = "section",
}: {
  words: VocabWord[];
  total: number;
  source: "firestore" | "fallback";
  categories?: string[];
  variant?: "section" | "page";
}) {
  const [active, setActive] = useState<string>("all");
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // New-word form fields.
  const [word, setWord] = useState("");
  const [pos, setPos] = useState(POS_OPTIONS[0]);
  const [definition, setDefinition] = useState("");
  const [status, setStatus] = useState<VocabStatus>("new");
  const [tagsInput, setTagsInput] = useState("");

  // Inline "add category" editor: which word is open + its draft text.
  const [tagEditFor, setTagEditFor] = useState<string | null>(null);
  const [tagDraft, setTagDraft] = useState("");

  // Standalone categories (created via the "+" chip, may have no words yet).
  const [customCats, setCustomCats] = useState<string[]>(categories);
  const [creatingCat, setCreatingCat] = useState(false);
  const [catDraft, setCatDraft] = useState("");
  // Categories hidden optimistically while a delete is in flight.
  const [hiddenCats, setHiddenCats] = useState<string[]>([]);

  // Chips = the user's standalone categories merged with any tags on words.
  const allTags = Array.from(
    new Set([...customCats, ...words.flatMap((w) => w.tags)]),
  )
    .filter((t) => !hiddenCats.includes(t))
    .sort((a, b) => a.localeCompare(b));

  function createCategory() {
    const name = catDraft.trim().slice(0, 24);
    setCreatingCat(false);
    setCatDraft("");
    if (!name) return;
    if (allTags.some((t) => t.toLowerCase() === name.toLowerCase())) {
      setActive(name);
      return;
    }
    setNotice(null);
    setCustomCats((c) => [...c, name]);
    setActive(name);
    startTransition(async () => {
      const res = await addVocabCategory(name);
      if (!res.ok) {
        setCustomCats((c) => c.filter((x) => x !== name));
        setNotice(res.error ?? "Could not create category.");
      }
    });
  }

  function deleteCategory(name: string) {
    setNotice(null);
    setHiddenCats((h) => [...h, name]);
    setCustomCats((c) => c.filter((x) => x !== name));
    if (active === name) setActive("all");
    startTransition(async () => {
      const res = await deleteVocabCategory(name);
      if (!res.ok) {
        setHiddenCats((h) => h.filter((x) => x !== name));
        setNotice(res.error ?? "Could not remove category.");
      }
    });
  }

  // "all" shows everything; any other filter narrows to that category.
  const visible =
    active === "all" ? words : words.filter((w) => w.tags.includes(active));

  function resetForm() {
    setWord("");
    setPos(POS_OPTIONS[0]);
    setDefinition("");
    setStatus("new");
    setTagsInput("");
  }

  function handleAdd() {
    setNotice(null);
    startTransition(async () => {
      const res = await addWord({
        word,
        pos,
        definition,
        status,
        tags: parseTags(tagsInput),
      });
      if (res.ok) {
        resetForm();
        setAdding(false);
      } else {
        setNotice(res.error ?? "Could not save word.");
      }
    });
  }

  function saveTags(w: VocabWord, tags: string[]) {
    setNotice(null);
    startTransition(async () => {
      const res = await setWordTags(w.id, tags);
      if (!res.ok) setNotice(res.error ?? "Could not update categories.");
    });
  }

  function addTag(w: VocabWord) {
    const tag = tagDraft.trim();
    setTagEditFor(null);
    setTagDraft("");
    if (!tag || w.tags.some((t) => t.toLowerCase() === tag.toLowerCase())) return;
    saveTags(w, [...w.tags, tag]);
  }

  function removeTag(w: VocabWord, tag: string) {
    saveTags(
      w,
      w.tags.filter((t) => t !== tag),
    );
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
          <input
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="categories, comma separated (e.g. travel, idioms)"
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

      <div className="mb-[14px] flex flex-wrap items-center gap-[7px]">
        <button
          type="button"
          onClick={() => setActive("all")}
          className={[
            "cursor-pointer rounded-[20px] border-[.5px] px-3 py-1 text-[11px] transition-all duration-150",
            active === "all"
              ? "border-[rgba(91,79,181,.4)] bg-violet-dim text-violet"
              : "border-border2 bg-transparent text-text2 hover:bg-bg3",
          ].join(" ")}
        >
          all
        </button>
        {allTags.map((f) => {
          const on = active === f;
          return (
            <span
              key={f}
              className={[
                "group/cat flex items-center gap-1 rounded-[20px] border-[.5px] py-1 pl-3 pr-2 text-[11px] transition-all duration-150",
                on
                  ? "border-[rgba(91,79,181,.4)] bg-violet-dim text-violet"
                  : "border-border2 bg-transparent text-text2 hover:bg-bg3",
              ].join(" ")}
            >
              <button
                type="button"
                onClick={() => setActive(f)}
                className="cursor-pointer"
              >
                {f}
              </button>
              <button
                type="button"
                onClick={() => deleteCategory(f)}
                disabled={pending}
                aria-label={`Delete category ${f}`}
                title="Delete category"
                className="flex size-[14px] items-center justify-center rounded-full text-[11px] leading-none text-text3 opacity-0 transition-opacity hover:text-rose group-hover/cat:opacity-100 [@media(hover:none)]:opacity-100"
              >
                ×
              </button>
            </span>
          );
        })}
        {creatingCat ? (
          <input
            autoFocus
            value={catDraft}
            onChange={(e) => setCatDraft(e.target.value)}
            onBlur={createCategory}
            onKeyDown={(e) => {
              if (e.key === "Enter") createCategory();
              if (e.key === "Escape") {
                setCreatingCat(false);
                setCatDraft("");
              }
            }}
            placeholder="New category"
            className="w-[110px] rounded-[20px] border-[.5px] border-violet-border bg-bg2 px-3 py-1 text-[11px] text-text outline-none placeholder:text-text3"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setNotice(null);
              setCreatingCat(true);
            }}
            title="Create a category"
            className="flex items-center gap-1 rounded-[20px] border-[.5px] border-dashed border-border px-3 py-1 text-[11px] text-violet transition-colors duration-150 hover:bg-violet-dim"
          >
            + New
          </button>
        )}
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

              <div className="mt-[8px] flex flex-wrap items-center gap-[4px]">
                {w.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-[3px] rounded-[6px] bg-violet-dim px-[6px] py-[2px] text-[9px] text-violet"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(w, tag)}
                      disabled={pending}
                      aria-label={`Remove ${tag}`}
                      className="leading-none text-violet/60 hover:text-rose"
                    >
                      ×
                    </button>
                  </span>
                ))}
                {tagEditFor === w.id ? (
                  <input
                    autoFocus
                    value={tagDraft}
                    onChange={(e) => setTagDraft(e.target.value)}
                    onBlur={() => addTag(w)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") addTag(w);
                      if (e.key === "Escape") {
                        setTagEditFor(null);
                        setTagDraft("");
                      }
                    }}
                    placeholder="category"
                    className="w-[78px] rounded-[6px] border-[.5px] border-border2 bg-bg px-[6px] py-[2px] text-[9px] text-text outline-none focus:border-border"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setTagEditFor(w.id);
                      setTagDraft("");
                    }}
                    className="rounded-[6px] border-[.5px] border-dashed border-border2 px-[6px] py-[2px] text-[9px] text-text3 transition-colors hover:border-violet hover:text-violet"
                  >
                    + category
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {source === "fallback" && (
        <div className="mt-[10px] text-[10px] text-text3">
          Sign in to save your vocabulary across sessions.
        </div>
      )}

      <Link
        href="/review"
        className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] border-[.5px] border-[rgba(123,110,200,.4)] bg-bg2 px-6 py-[11px] text-[13px] font-medium text-violet transition-colors duration-150 hover:bg-violet-dim [&_svg]:size-4"
      >
        <FlashcardIcon />
        Start flashcard review
      </Link>
    </div>
  );
}
