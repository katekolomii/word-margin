import Link from "next/link";
import { ButtonLink } from "@/components/skills/Button";
import { Notice } from "@/components/ui/Notice";
import { SectionTitle } from "@/components/ui/PageHeader";
import { WordMark } from "@/components/ui/WordMark";
import type { VocabResult, VocabStatus } from "@/lib/vocab";

const SHOWN = 4;
const STAGES: VocabStatus[] = ["new", "reviewing", "mastered"];

/** The Dashboard margin: the learner's latest saved words and their stages. */
export default function SavedWords({ words, source }: Pick<VocabResult, "words" | "source">) {
  const latest = words.slice(-SHOWN).reverse();

  return (
    <section
      aria-labelledby="saved-words"
      className="flex flex-col rounded-xl border border-border2 bg-bg2 p-5 shadow-card sm:p-6"
    >
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <SectionTitle id="saved-words">My vocabulary</SectionTitle>
        {latest.length > 0 && (
          <Link href="/words" className="-my-2 rounded-sm py-2 text-sm font-bold text-rose hover:text-indigo">
            All words
          </Link>
        )}
      </div>

      {latest.length > 0 ? (
        <ul className="flex flex-1 flex-col justify-between divide-y divide-border2">
          {latest.map((w) => (
            <li key={w.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-baseline justify-between gap-4">
                <div className="min-w-0 break-words font-reading text-xl text-text">
                  <WordMark stage={w.status} labelled>
                    {w.word}
                  </WordMark>
                </div>
                <span className="shrink-0 text-xs text-text3">{w.status}</span>
              </div>
              <p className="mt-1 line-clamp-2 text-sm text-text2">
                <span className="lowercase text-text3">{w.pos}</span> {w.def}
              </p>
            </li>
          ))}
        </ul>
      ) : source === "fallback" ? (
        <Notice tone="error">Your words could not be loaded.</Notice>
      ) : (
        <div className="flex flex-1 flex-col items-start">
          <p className="text-base text-text">No saved words yet</p>
          <p className="mt-1 text-sm text-text2">
            Save words while reading or listening, or add them on your vocabulary page.
          </p>
          <p className="mt-6 text-sm text-text2">The line under a word fills in as you learn it</p>
          <ul className="mb-6 mt-3 flex flex-wrap gap-x-6 gap-y-3 font-reading text-lg text-text">
            {STAGES.map((stage) => (
              <li key={stage}>
                <WordMark stage={stage} labelled>
                  {stage}
                </WordMark>
              </li>
            ))}
          </ul>
          <ButtonLink href="/words" variant="soft" className="mt-auto">
            Go to vocabulary
          </ButtonLink>
        </div>
      )}
    </section>
  );
}
