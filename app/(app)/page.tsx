import type { ComponentType, SVGProps } from "react";
import Link from "next/link";
import {
  FlameIcon,
  CalendarIcon,
  BookmarkIcon,
  ReadingIcon,
  ListeningIcon,
  WritingIcon,
  SpeakingIcon,
} from "./_components/icons";
import SavedWords from "./_components/SavedWords";
import { Logo } from "@/components/ui/Logo";
import { PageShell, SectionTitle } from "@/components/ui/PageHeader";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { getStats, getWeeklyActivity } from "@/lib/dashboard";
import { getProfile } from "@/lib/profile";
import { getVocabWords } from "@/lib/vocab";

type NavCard = {
  title: string;
  desc: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  href: string;
};

const ctas: NavCard[] = [
  { title: "Plan", desc: "Set up your weekly learning schedule", icon: CalendarIcon, href: "/planner" },
  { title: "Review", desc: "Flashcard practice from saved words", icon: BookmarkIcon, href: "/review" },
];

const skills: NavCard[] = [
  { title: "Reading", desc: "Paste any text", icon: ReadingIcon, href: "/reading" },
  { title: "Listening", desc: "Drop a YouTube URL", icon: ListeningIcon, href: "/listening" },
  { title: "Writing", desc: "Pick a topic", icon: WritingIcon, href: "/writing" },
  { title: "Speaking", desc: "Record + feedback", icon: SpeakingIcon, href: "/speaking" },
];

const footerItems = ["Reading", "Listening", "Writing", "Speaking", "Vocabulary", "Flashcards", "Weekly Plan"];

const CARD = "rounded-xl border border-border2 bg-bg2 shadow-card";

function NavCards({ items, className }: { items: NavCard[]; className: string }) {
  return (
    <ul className={`grid gap-4 ${className}`}>
      {items.map(({ title, desc, icon: Icon, href }) => (
        <li key={href}>
          <Link
            href={href}
            className={`${CARD} flex h-full gap-3 p-4 transition-colors duration-150 hover:border-rose-line hover:bg-bg3 sm:p-5`}
          >
            <Icon className="mt-1 size-[18px] shrink-0 text-text3" />
            <span className="min-w-0">
              <span className="block text-lg font-bold text-text">{title}</span>
              <span className="mt-1 block text-sm text-text2">{desc}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function HomePage() {
  const [s, weekly, profile, vocab] = await Promise.all([
    getStats(),
    getWeeklyActivity(),
    getProfile(),
    getVocabWords(),
  ]);
  const firstName = profile.name.split(" ")[0];
  const now = new Date();
  const todayIndex = (now.getDay() + 6) % 7; // the chart starts on Monday
  const todayLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(now);

  const stats = [
    { label: "Completed", value: s.completed, sub: "Total tasks" },
    { label: "Time invested", value: s.hours, sub: "Total hours of learning" },
    { label: "Words saved", value: s.wordsSaved, sub: s.wordsThisWeek > 0 ? `↑ ${s.wordsThisWeek} this week` : null },
  ];

  return (
    <PageShell>
      <header className="mb-8">
        <div className="mb-6 flex items-center justify-between gap-4 border-b border-border2 pb-3 text-sm text-text3">
          <Logo />
          <span>{todayLabel}</span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h1 className="min-w-0 break-words font-serif font-semibold text-[32px] leading-[1.15] text-text sm:text-[40px]">
            Hi, {firstName}.
          </h1>
          {s.streak > 0 && (
            <p className="flex items-center gap-2 text-base text-text">
              <FlameIcon className="size-[18px] text-rose" />
              {s.streak}-day streak
            </p>
          )}
        </div>
      </header>

      <dl className={`${CARD} mb-4 grid grid-cols-3 divide-x divide-border2`}>
        {stats.map(({ label, value, sub }) => (
          <div key={label} className="flex min-w-0 flex-col px-3 py-4 sm:px-6 sm:py-5">
            <dt className="text-sm text-text2">{label}</dt>
            <dd className="mt-2 text-2xl leading-8 sm:text-[32px] tabular-nums text-text">{value}</dd>
            {sub && <dd className="mt-2 text-xs text-text3 sm:text-sm">{sub}</dd>}
          </div>
        ))}
      </dl>

      <div className="mb-10 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section aria-labelledby="this-week" className={`${CARD} flex flex-col p-5 sm:p-6`}>
          <div className="flex items-baseline justify-between gap-4">
            <SectionTitle id="this-week">This Week</SectionTitle>
            <span className="whitespace-nowrap text-sm text-text3">{weekly.rangeLabel}</span>
          </div>
          <p className="mt-1 text-base text-text2">{weekly.percentComplete}% of plan complete</p>

          <ol className="mt-6 flex min-h-[120px] flex-1 gap-2 sm:gap-3">
            {weekly.bars.map(({ day, level, count }, i) => {
              const today = i === todayIndex;
              return (
                <li key={day} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className={`min-h-[2px] w-full rounded-t-sm ${count === 0 ? "bg-bg4" : today ? "bg-rose" : "bg-bar"}`}
                      style={{ height: `${level * 100}%` }}
                    />
                  </div>
                  <span
                    aria-current={today ? "date" : undefined}
                    className={`text-xs sm:text-sm ${today ? "font-bold text-rose" : "text-text3"}`}
                  >
                    {day}
                    <span className="sr-only">
                      : {count} {count === 1 ? "task" : "tasks"} completed
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>

          <div className="mt-6 border-t border-border2 pt-4">
            <div className="mb-2 flex items-center justify-between text-sm text-text2">
              <span>Weekly plan</span>
              <span className="tabular-nums">{weekly.percentComplete}%</span>
            </div>
            <ProgressBar label="Weekly plan" value={weekly.percentComplete} />
          </div>
        </section>

        <SavedWords words={vocab.words} source={vocab.source} />
      </div>

      <NavCards items={ctas} className="mb-10 sm:grid-cols-2" />

      <section aria-labelledby="practice" className="mb-10">
        <div className="mb-4">
          <SectionTitle id="practice">Practice</SectionTitle>
        </div>
        <NavCards items={skills} className="grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4" />
      </section>

      <ul className="flex flex-wrap gap-x-6 gap-y-2 border-t border-border2 pt-4 text-sm text-text3">
        {footerItems.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </PageShell>
  );
}
