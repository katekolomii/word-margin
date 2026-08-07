import type { ComponentType, CSSProperties, SVGProps } from "react";
import Link from "next/link";
import {
  FlameIcon,
  TrophyIcon,
  ClockIcon,
  LayersThinIcon,
  CalendarIcon,
  BookmarkIcon,
  ReadingIcon,
  ListeningIcon,
  WritingIcon,
  SpeakingIcon,
} from "./_components/icons";
import { getStats, getWeeklyActivity } from "@/lib/dashboard";
import { getProfile } from "@/lib/profile";

type IconType = ComponentType<SVGProps<SVGSVGElement>>;

const MAX_BAR_PX = 82;

/** Blush (#E7C6CC) → burgundy (#7C1F35) → oxblood (#5C1622): busier days ink darker. */
function barBackground(height: number): string {
  const ratio = Math.max(0, Math.min(1, height / MAX_BAR_PX));
  if (ratio === 0) return "var(--bg4)";
  let r: number, g: number, b: number;
  if (ratio < 0.5) {
    const t = ratio * 2;
    r = Math.round(231 + t * (124 - 231));
    g = Math.round(198 + t * (31 - 198));
    b = Math.round(204 + t * (53 - 204));
  } else {
    const t = (ratio - 0.5) * 2;
    r = Math.round(124 + t * (92 - 124));
    g = Math.round(31 + t * (22 - 31));
    b = Math.round(53 + t * (34 - 53));
  }
  return `rgb(${r},${g},${b})`;
}

const ctas: {
  title: string;
  kicker: string;
  desc: string;
  icon: IconType;
  href: string;
  tabBg: string;
}[] = [
  {
    title: "Plan",
    kicker: "01",
    desc: "Set up your weekly learning schedule",
    icon: CalendarIcon,
    href: "/planner",
    tabBg: "var(--butter)",
  },
  {
    title: "Review",
    kicker: "02",
    desc: "Flashcard practice from saved words",
    icon: BookmarkIcon,
    href: "/review",
    tabBg: "var(--blush)",
  },
];

const quickNav: {
  name: string;
  sub: string;
  icon: IconType;
  href: string;
  tilt: string;
}[] = [
  { name: "Reading", sub: "Paste any text", icon: ReadingIcon, href: "/reading", tilt: "-1.4deg" },
  { name: "Listening", sub: "Drop a YouTube URL", icon: ListeningIcon, href: "/listening", tilt: "1deg" },
  { name: "Writing", sub: "Pick a topic", icon: WritingIcon, href: "/writing", tilt: "-0.7deg" },
  { name: "Speaking", sub: "Record + feedback", icon: SpeakingIcon, href: "/speaking", tilt: "1.6deg" },
];

const tickerItems = [
  "Reading",
  "Listening",
  "Writing",
  "Speaking",
  "Vocabulary",
  "Flashcards",
  "Weekly Plan",
];

export default async function HomePage() {
  const [s, weekly, profile] = await Promise.all([
    getStats(),
    getWeeklyActivity(),
    getProfile(),
  ]);
  const firstName = profile.name.split(" ")[0];
  const todayLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  const stats: {
    label: string;
    value: string;
    sub: string;
    icon: IconType;
    accent?: boolean;
  }[] = [
    { label: "Completed", value: String(s.completed), sub: "Total tasks", icon: TrophyIcon, accent: true },
    { label: "Time invested", value: String(s.hours), sub: "Total hours of learning", icon: ClockIcon },
    { label: "Words saved", value: String(s.wordsSaved), sub: `↑ ${s.wordsThisWeek} this week`, icon: LayersThinIcon },
  ];

  return (
    <main className="relative mx-auto w-full max-w-[900px] px-6 py-[40px] md:px-[48px]">
      {/* MASTHEAD */}
      <div className="anim-fade-up mb-10">
        <div className="mb-7 flex items-center justify-between border-t border-border pt-3">
          <span className="eyebrow">The Lang Space</span>
          <span className="eyebrow">{todayLabel}</span>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
          <h1 className="font-serif text-[38px] font-normal leading-[1.05] tracking-[-0.01em] text-text sm:text-[52px]">
            Hi,{" "}
            <em className="italic font-medium text-rose">{firstName}</em>
            <span className="text-rose">.</span>
          </h1>
          <div className="mb-2 flex w-fit shrink-0 items-center gap-[7px] rounded-full border border-rose-line bg-rose-dim px-[14px] py-[7px] font-mono text-[10px] uppercase tracking-[.14em] text-rose">
            <FlameIcon className="size-[13px]" />
            {s.streak}-day streak
          </div>
        </div>
      </div>

      {/* STATS */}
      <div className="anim-d1 mb-9 grid grid-cols-3 gap-[14px]">
        {stats.map(({ label, value, sub, icon: Icon, accent }) => (
          <div
            key={label}
            className={[
              "relative overflow-hidden rounded-[4px] border px-5 py-[20px]",
              accent
                ? "border-transparent bg-cobalt shadow-card"
                : "border-border2 bg-bg2 shadow-card",
            ].join(" ")}
          >
            <div
              className={[
                "absolute right-[16px] top-[16px] [&_svg]:size-[20px]",
                accent ? "text-bg/25" : "text-text3/50",
              ].join(" ")}
            >
              <Icon />
            </div>
            <div
              className={[
                /* tracking tightens on phones; pr keeps it clear of the corner icon */
                "mb-[10px] pr-7 font-mono text-[9px] uppercase tracking-[.06em] sm:text-[10px] sm:tracking-[.18em]",
                accent ? "text-bg/55" : "text-text3",
              ].join(" ")}
            >
              {label}
            </div>
            <div
              className={[
                "font-serif text-[42px] font-normal leading-none",
                accent ? "text-bg" : "text-text",
              ].join(" ")}
            >
              {value}
            </div>
            <div
              className={[
                "mt-[7px] text-[11px]",
                accent ? "text-bg/55" : "text-rose",
              ].join(" ")}
            >
              {sub}
            </div>
          </div>
        ))}
      </div>

      {/* WEEKLY CHART — folder panel */}
      <div className="anim-d2 folder mb-9 bg-bg2">
        <div className="folder-tab bg-bg2">
          <span className="eyebrow !text-text2">This Week</span>
        </div>
        <div className="rounded-[4px] rounded-tl-none border border-border2 bg-bg2 px-7 py-6 shadow-card">
          <div className="mb-6 flex items-baseline justify-between">
            <div className="font-serif text-[22px] italic text-text">
              {weekly.percentComplete}% of plan complete
            </div>
            <div className="eyebrow whitespace-nowrap">{weekly.rangeLabel}</div>
          </div>

          <div className="mb-[16px] flex h-[90px] items-end gap-[10px]">
            {weekly.bars.map(({ day, height }) => (
              <div key={day} className="flex flex-1 flex-col items-center gap-[7px]">
                <div
                  className="min-h-[3px] w-full rounded-[2px_2px_0_0] transition-opacity duration-150 hover:opacity-75"
                  style={{ height: `${height}px`, background: barBackground(height) }}
                />
                <div className="font-mono text-[9px] uppercase tracking-[.12em] text-text3">
                  {day}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-border3 pt-[16px]">
            <div className="mb-[9px] flex items-center justify-between">
              <div className="eyebrow">Weekly plan</div>
              <div className="font-mono text-[11px] text-text2">
                {weekly.percentComplete}%
              </div>
            </div>
            <div className="h-[5px] w-full overflow-hidden rounded-full bg-bg4">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blush-deep via-rose to-indigo transition-[width] duration-500"
                style={{ width: `${weekly.percentComplete}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* PLAN & REVIEW — folder cards */}
      <div className="anim-d3 mb-9 grid grid-cols-1 gap-[18px] sm:grid-cols-2">
        {ctas.map(({ title, kicker, desc, icon: Icon, href, tabBg }) => (
          <Link key={title} href={href} className="folder group block">
            <div className="folder-tab" style={{ background: tabBg }}>
              <span className="font-mono text-[10px] tracking-[.18em] text-text2">
                {kicker}
              </span>
            </div>
            <div
              className="flex items-center gap-4 rounded-[4px] rounded-tl-none border border-border2 bg-bg2 px-6 py-[24px] shadow-card transition-colors duration-200 group-hover:border-rose-line group-hover:bg-bg3"
              style={{ borderTopColor: tabBg }}
            >
              <div className="flex size-11 shrink-0 items-center justify-center rounded-[3px] bg-rose-dim text-rose [&_svg]:size-[21px]">
                <Icon />
              </div>
              <div>
                <div className="mb-[3px] font-serif text-[20px] text-text">{title}</div>
                <div className="text-[12px] leading-snug text-text3">{desc}</div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* SKILLS — snapshots */}
      <div className="anim-d4 mb-9">
        <div className="eyebrow-rule mb-5">
          <span className="eyebrow">Practice</span>
        </div>
        <div className="grid grid-cols-2 gap-[14px] sm:grid-cols-4">
          {quickNav.map(({ name, sub, icon: Icon, href, tilt }) => (
            <Link
              key={name}
              href={href}
              className="snapshot block rounded-[3px] p-[10px] pb-[14px]"
              style={{ "--tilt": tilt } as CSSProperties}
            >
              <div className="mb-[12px] flex aspect-4/3 items-center justify-center rounded-[2px] bg-blush text-rose [&_svg]:size-[26px]">
                <Icon />
              </div>
              <div className="px-[2px]">
                <div className="mb-[3px] font-serif text-[15px] italic text-text">{name}</div>
                {/* fixed height keeps the four captions on a common baseline */}
                <div className="flex h-[22px] items-start font-mono text-[9px] uppercase leading-tight tracking-[.1em] text-text3">
                  {sub}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* TICKER */}
      <div className="anim-d5 marquee border-y border-border2 py-[10px]">
        <div className="marquee-track">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
              {tickerItems.map((item) => (
                <span key={item} className="flex items-center">
                  <span className="eyebrow px-5">{item}</span>
                  <span className="text-[8px] text-rose">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
