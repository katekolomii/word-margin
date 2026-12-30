import type { ComponentType, CSSProperties, SVGProps } from "react";
import Link from "next/link";
import {
  FlameIcon,
  TrophyIcon,
  ClockIcon,
  LayersIcon,
  CalendarIcon,
  BookmarkIcon,
  ReadingIcon,
  ListeningIcon,
  WritingIcon,
  SpeakingIcon,
} from "./_components/icons";
import SavedWords from "./_components/SavedWords";
import { Folder } from "@/components/ui/Folder";
import { Logo } from "@/components/ui/Logo";
import { SectionTitle } from "@/components/ui/PageHeader";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { getStats, getWeeklyActivity } from "@/lib/dashboard";
import { getProfile } from "@/lib/profile";
import { getVocabWords } from "@/lib/vocab";

type IconType = ComponentType<SVGProps<SVGSVGElement>>;

const ctas: { title: string; number: string; desc: string; icon: IconType; href: string }[] = [
  { title: "Plan", number: "01", desc: "Set up your weekly learning schedule", icon: CalendarIcon, href: "/planner" },
  { title: "Review", number: "02", desc: "Flashcard practice from saved words", icon: BookmarkIcon, href: "/review" },
];

const skills: { name: string; sub: string; icon: IconType; href: string; tilt: string }[] = [
  { name: "Reading", sub: "Paste any text", icon: ReadingIcon, href: "/reading", tilt: "-1.4deg" },
  { name: "Listening", sub: "Drop a YouTube URL", icon: ListeningIcon, href: "/listening", tilt: "1deg" },
  { name: "Writing", sub: "Pick a topic", icon: WritingIcon, href: "/writing", tilt: "-0.7deg" },
  { name: "Speaking", sub: "Record + feedback", icon: SpeakingIcon, href: "/speaking", tilt: "1.6deg" },
];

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

  const stats: { label: string; value: string | number; sub: string | null; icon: IconType; accent?: boolean }[] = [
    { label: "Completed", value: s.completed, sub: "Total tasks", icon: TrophyIcon, accent: true },
    { label: "Time invested", value: s.hours, sub: "Total hours of learning", icon: ClockIcon },
    {
      label: "Words saved",
      value: s.wordsSaved,
      sub: s.wordsThisWeek > 0 ? `↑ ${s.wordsThisWeek} this week` : null,
      icon: LayersIcon,
    },
  ];

  return (
    <main className="mx-auto w-full max-w-[900px] px-4 py-8 sm:px-6 md:px-12 md:py-10">
      {/* Masthead */}
      <header className="mb-10">
        <div className="mb-7 flex items-center justify-between gap-4 border-t border-border pt-4 text-sm text-text2">
          <Logo />
          <span>{todayLabel}</span>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <h1 className="min-w-0 break-words font-serif text-[38px] font-semibold leading-[1.05] text-text sm:text-[52px]">
            Hi, {firstName}.
          </h1>
          {s.streak > 0 && (
            <p className="mb-1 flex items-center gap-2 rounded-full border border-rose-line bg-rose-dim px-4 py-2 text-sm font-bold text-rose">
              <FlameIcon className="size-4" />
              {s.streak}-day streak
            </p>
          )}
        </div>
      </header>

      {/* Stats */}
      <dl className="mb-10 grid grid-cols-3 gap-2 sm:gap-4">
        {stats.map(({ label, value, sub, icon: Icon, accent }) => (
          <div
            key={label}
            className={`relative flex min-w-0 flex-col rounded-xl border px-3 py-4 sm:p-5 ${
              accent ? "border-rose bg-rose text-white" : "border-border bg-bg2"
            }`}
          >
            <Icon
              className={`absolute right-4 top-4 hidden size-5 sm:block ${accent ? "text-white" : "text-text3"}`}
            />
            <dt className={`text-xs sm:pr-7 sm:text-sm ${accent ? "" : "text-text2"}`}>{label}</dt>
            <dd className="mt-3 break-words font-serif text-[32px] font-semibold leading-none [font-variant-numeric:lining-nums] sm:text-[42px]">
              {value}
            </dd>
            {sub && <dd className={`mt-2 text-xs ${accent ? "" : "text-text2"}`}>{sub}</dd>}
          </div>
        ))}
      </dl>

      {/* Week */}
      <Folder tab={<h2 id="this-week">This Week</h2>} labelledBy="this-week" className="mb-10">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="font-serif text-2xl font-semibold text-text [font-variant-numeric:lining-nums]">
            {weekly.percentComplete}% of plan complete
          </p>
          <span className="whitespace-nowrap text-sm text-text2">{weekly.rangeLabel}</span>
        </div>
        <ol className="flex h-[124px] gap-2 sm:gap-3">
          {weekly.bars.map(({ day, level, count }, i) => {
            const today = i === todayIndex;
            return (
              <li key={day} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex w-full flex-1 items-end">
                  <div
                    className={`min-h-[3px] w-full rounded-t-sm ${count === 0 ? "bg-bg4" : today ? "bg-rose" : "bg-bar"}`}
                    style={{ height: `${level * 100}%` }}
                  />
                </div>
                <span
                  aria-current={today ? "date" : undefined}
                  className={`text-xs ${today ? "font-bold text-rose" : "text-text2"}`}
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
        <div className="mt-5 border-t border-border2 pt-5">
          <ProgressBar label="Weekly plan" value={weekly.percentComplete} />
        </div>
      </Folder>

      <SavedWords words={vocab.words} source={vocab.source} />

      {/* Plan and Review */}
      <ul className="mb-10 grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
        {ctas.map(({ title, number, desc, icon: Icon, href }) => (
          <li key={href}>
            <Link href={href} className="group block">
              <Folder tab={<span aria-hidden="true">{number}</span>} interactive>
                <span className="flex items-center gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-rose-dim text-rose">
                    <Icon className="size-[21px]" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-lg font-bold text-text">{title}</span>
                    <span className="block text-sm text-text2">{desc}</span>
                  </span>
                </span>
              </Folder>
            </Link>
          </li>
        ))}
      </ul>

      {/* Skills, as photos on the page */}
      <section aria-labelledby="skills">
        <div className="mb-5 flex items-center gap-3 after:h-px after:flex-1 after:bg-border">
          <SectionTitle id="skills">Skills</SectionTitle>
        </div>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {skills.map(({ name, sub, icon: Icon, href, tilt }) => (
            <li key={href}>
              <Link href={href} className="snapshot" style={{ "--tilt": tilt } as CSSProperties}>
                <span className="mb-3 flex aspect-4/3 items-center justify-center rounded-sm bg-rose-dim text-rose">
                  <Icon className="size-[26px]" />
                </span>
                <span className="block px-0.5 font-bold text-text">{name}</span>
                <span className="block min-h-9 px-0.5 text-xs text-text2">{sub}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
