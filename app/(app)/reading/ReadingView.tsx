"use client";

import { useState } from "react";
import { Button } from "@/components/skills/Button";
import { Icon } from "@/components/skills/Icon";
import { LookupText } from "@/components/skills/LookupText";
import { Study, studyNote } from "@/components/skills/Study";
import { useStudy } from "@/components/skills/useStudy";
import { ChoiceGroup } from "@/components/ui/ChoiceGroup";
import { SectionTitle } from "@/components/ui/PageHeader";
import { APP_NAME } from "@/lib/brand";
import { LEVELS, type Level } from "@/lib/data/topics";
import { makeQuiz } from "@/lib/skills/ai";
import type { SavedWordMap } from "@/lib/vocab";

const SAMPLE =
  "The old trees stood like sentinels, their roots threading deep into the earth. Sunlight filtered through the canopy in narrow beams, catching dust motes suspended in the still air. A wistful silence blanketed the forest floor, broken only by the occasional creak of branches overhead.\n\nFor centuries these trees had witnessed the passage of seasons — each ring of growth a quiet record of drought and flood, of austere winters and abundant springs. They asked nothing and gave everything: shelter, oxygen, the slow accumulation of leaf into soil.\n\nTo stand among them was to feel simultaneously ephemeral and rooted — as though the forest absorbed your smallness and returned it to you as belonging.";
const GENRES = [
  { value: "article", label: "Article" },
  { value: "short", label: "Short story" },
  { value: "academic", label: "Academic" },
] as const;
type Genre = (typeof GENRES)[number]["value"];

const MAX_CHARS = 5000;

const STEPS = [
  { key: "add", label: "Add text" },
  { key: "read", label: "Read" },
  { key: "quiz", label: "Quiz" },
  { key: "tutor", label: "Tutor" },
];

export default function ReadingView({
  userLevel,
  savedWords,
}: {
  userLevel: Level;
  savedWords: SavedWordMap;
}) {
  const study = useStudy("reading", savedWords);
  const { session, words } = study;
  const [draft, setDraft] = useState("");
  const [level, setLevel] = useState<Level>(userLevel);
  const [genre, setGenre] = useState<Genre | null>(null);
  /** What the open text is, for the line above it. */
  const [source, setSource] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    const pasted = draft.trim();
    // Empty box → study the built-in sample. Otherwise require enough real text
    // to comprehend before spending an AI call.
    if (pasted && pasted.split(/\s+/).length < 12) {
      setError("Please paste a longer text, at least a couple of sentences.");
      return;
    }
    const text = (pasted || SAMPLE).trim();
    setError(null);
    setGenerating(true);
    const result = await makeQuiz(text, level);
    setGenerating(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSource(pasted ? (GENRES.find((g) => g.value === genre)?.label ?? "Your text") : "Sample text");
    study.start(text, level, result.questions);
  }

  const form = (
    <section aria-labelledby="add-title">
      <SectionTitle id="add-title" step={0}>
        What would you like to read today?
      </SectionTitle>
      <textarea
        aria-labelledby="add-title"
        aria-describedby="add-count"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        maxLength={MAX_CHARS}
        placeholder={`Paste an article, a story or a paragraph. ${APP_NAME} writes questions for your level. Leave it empty to read a sample.`}
        className="mt-3 block min-h-[180px] w-full resize-y rounded-md border border-field bg-bg2 px-4 py-3 text-base leading-6 text-text placeholder:text-text3"
      />
      <p id="add-count" className="mt-2 text-sm tabular-nums text-text3">
        {draft.length} / {MAX_CHARS} characters
      </p>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-3">
          <ChoiceGroup
            label="Your level"
            options={LEVELS.map((l) => ({ value: l, label: l }))}
            value={level}
            onChange={setLevel}
          />
          <ChoiceGroup
            label="Kind of text"
            options={GENRES}
            value={genre}
            onChange={(g) => setGenre(g === genre ? null : g)}
          />
        </div>
        <Button onClick={generate} disabled={generating}>
          <Icon name={generating ? "clock" : "reading"} size={18} />
          {generating ? "Preparing…" : "Start reading"}
        </Button>
      </div>
    </section>
  );

  return (
    <Study
      study={study}
      title="Reading"
      steps={STEPS}
      onStep={study.go}
      form={form}
      source={source}
      error={error}
      lastPart="final paragraph"
    >
      {session && (
        <section aria-labelledby="read-title">
          <SectionTitle id="read-title" step={1}>
            Select a word to see its meaning
          </SectionTitle>
          <div className="mt-6" onClick={(e) => e.stopPropagation()}>
            <LookupText
              text={session.text}
              selected={words.selAt}
              note={studyNote(words)}
              noteLabel={`Note: ${words.sel?.word ?? ""}`}
              stageOf={words.stageOf}
              isNew={words.isNew}
              onWord={(word, at) =>
                words.open(
                  word,
                  at,
                  session.text.split(/(?<=[.!?])\s+/).find((s) => s.includes(word)) ?? session.text,
                )
              }
              onClose={words.close}
            />
          </div>
        </section>
      )}
    </Study>
  );
}
