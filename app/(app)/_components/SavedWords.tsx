import Link from "next/link";
import { ButtonLink } from "@/components/skills/Button";
import { BlankNotebook } from "@/components/ui/BlankNotebook";
import { Folder } from "@/components/ui/Folder";
import { Notice } from "@/components/ui/Notice";
import { WordMark } from "@/components/ui/WordMark";
import type { VocabResult } from "@/lib/vocab";

const SHOWN = 4;

/** The Dashboard folder with the learner's latest saved words and their stages. */
export default function SavedWords({ words, source }: Pick<VocabResult, "words" | "source">) {
  const latest = words.slice(-SHOWN).reverse();

  return (
    <Folder tab={<h2 id="saved-words">Words</h2>} labelledBy="saved-words" className="mb-10">
      {latest.length > 0 ? (
        <>
          <ul className="grid gap-x-10 sm:grid-cols-2">
            {latest.map((w) => (
              <li key={w.id} className="border-b border-border2 pb-4 pt-3">
                <div className="flex items-baseline justify-between gap-4">
                  <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 font-reading">
                    <span className="min-w-0 break-words text-xl text-text">
                      <WordMark stage={w.status} labelled>
                        {w.word}
                      </WordMark>
                    </span>
                    <em className="text-sm lowercase text-text3">{w.pos}</em>
                  </div>
                  <span className="shrink-0 text-xs text-text3">{w.status}</span>
                </div>
                <p className="mt-2 line-clamp-2 font-reading text-base text-text2">{w.def}</p>
              </li>
            ))}
          </ul>
          <Link
            href="/words"
            className="-mb-2 mt-3 inline-flex min-h-9 items-center rounded-sm text-sm font-bold text-rose hover:text-indigo"
          >
            All words
          </Link>
        </>
      ) : source === "fallback" ? (
        <Notice tone="error">Your words could not be loaded.</Notice>
      ) : (
        <div className="flex flex-col items-start gap-x-10 gap-y-2 sm:flex-row sm:items-center">
          <div className="w-full max-w-[260px] shrink-0">
            <BlankNotebook />
          </div>
          <div>
            <p className="font-serif text-2xl font-semibold leading-8 text-balance text-text">
              Words you save while reading appear here
            </p>
            <ButtonLink href="/reading" className="mt-5">
              Choose something to read
            </ButtonLink>
          </div>
        </div>
      )}
    </Folder>
  );
}
