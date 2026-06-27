import type { ComponentType, SVGProps } from "react";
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

/** Cobalt (#3A52C4) → Violet (#7B6EC8) → Rose (#C45C6A) based on 0-1 ratio. */
function barBackground(height: number): string {
  const ratio = Math.max(0, Math.min(1, height / MAX_BAR_PX));
  if (ratio === 0) return "var(--bg4)";
  let r: number, g: number, b: number;
  if (ratio < 0.5) {
    const t = ratio * 2;
    r = Math.round(58 + t * (123 - 58));
    g = Math.round(82 + t * (110 - 82));
    b = Math.round(196 + t * (200 - 196));
  } else {
    const t = (ratio - 0.5) * 2;
    r = Math.round(123 + t * (196 - 123));
    g = Math.round(110 + t * (92 - 110));
    b = Math.round(200 + t * (106 - 200));
  }
  return `rgb(${r},${g},${b})`;
}

const ctas: {
  title: string;
  desc: string;
  icon: IconType;
  variant: "violet";
  href: string;
}[] = [
  { title: "Plan", desc: "Set up your weekly learning schedule", icon: CalendarIcon, variant: "violet", href: "/planner" },
  { title: "Review", desc: "Flashcard practice from saved words", icon: BookmarkIcon, variant: "violet", href: "/review" },
];

const quickNav: {
  name: string;
  sub: string;
  icon: IconType;
  iconBg: string;
  iconColor: string;
  href: string;
}[] = [
  { name: "Reading", sub: "Paste any text", icon: ReadingIcon, iconBg: "bg-violet-dim", iconColor: "text-violet", href: "/reading" },
  { name: "Listening", sub: "Drop a YouTube URL", icon: ListeningIcon, iconBg: "bg-cobalt-dim", iconColor: "text-cobalt", href: "/listening" },
  { name: "Writing", sub: "Pick a topic, start writing", icon: WritingIcon, iconBg: "bg-violet-dim", iconColor: "text-violet", href: "/writing" },
  { name: "Speaking", sub: "Record + AI feedback", icon: SpeakingIcon, iconBg: "bg-violet-dim", iconColor: "text-violet", href: "/speaking" },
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
    <main className="mx-auto w-full max-w-[900px] px-6 py-[40px] md:px-[48px]">
      {/* GREETING */}
      <div className="anim-fade-up mb-8 flex items-end justify-between">
        <div>
          <div className="mb-[5px] text-[11px] uppercase tracking-[.12em] text-text3">
            {todayLabel}
          </div>
          <div className="font-serif text-[38px] font-normal leading-[1.15] text-text">
            Hi, <em className="italic text-rose">{firstName}!</em>
          </div>
        </div>
        <div className="flex items-center gap-[6px] rounded-[20px] border-[.5px] border-rose-line bg-rose-dim px-[14px] py-[6px] text-[12px] text-rose">
          <FlameIcon className="size-[14px]" />
          {s.streak}-day streak
        </div>
      </div>

      {/* STATS */}
      <div className="anim-d1 mb-8 grid grid-cols-3 gap-[14px]">
        {stats.map(({ label, value, sub, icon: Icon, accent }) => (
          <div
            key={label}
            className={[
              "relative overflow-hidden rounded-[16px] border-[.5px] px-5 py-[18px] shadow-card",
              accent ? "border-[rgba(58,82,196,.5)] bg-cobalt" : "border-border bg-bg2",
            ].join(" ")}
          >
            <div
              className={[
                "absolute right-[16px] top-[14px] [&_svg]:size-[22px]",
                accent ? "text-white/30" : "opacity-35",
              ].join(" ")}
            >
              <Icon />
            </div>
            <div
              className={[
                "mb-[6px] text-[11px] uppercase tracking-[.08em]",
                accent ? "text-white/50" : "text-text3",
              ].join(" ")}
            >
              {label}
            </div>
            <div
              className={[
                "font-serif text-[36px] font-light leading-none",
                accent ? "text-white" : "text-text",
              ].join(" ")}
            >
              {value}
            </div>
            <div className={["mt-[5px] text-[11px]", accent ? "text-white/50" : "text-rose"].join(" ")}>
              {sub}
            </div>
          </div>
        ))}
      </div>

      {/* WEEKLY CHART */}
      <div className="anim-d2 mb-8 rounded-[16px] border-[.5px] border-border bg-bg2 px-7 py-6 shadow-card">
        <div className="mb-5 flex items-center justify-between">
          <div className="font-serif text-[18px] font-normal text-text">This Week</div>
          <div className="text-[11px] text-text3">{weekly.rangeLabel}</div>
        </div>
        <div className="mb-[14px] flex h-[90px] items-end gap-[10px]">
          {weekly.bars.map(({ day, height }) => (
            <div key={day} className="flex flex-1 flex-col items-center gap-[5px]">
              <div
                className="min-h-[4px] w-full rounded-[5px_5px_0_0] transition-opacity duration-150 hover:opacity-75"
                style={{ height: `${height}px`, background: barBackground(height) }}
              />
              <div className="text-[10px] text-text3">{day}</div>
            </div>
          ))}
        </div>
        <div className="border-t-[.5px] border-border2 pt-[14px]">
          <div className="mb-2 flex items-center justify-between">
            <div className="text-[11px] uppercase tracking-[.06em] text-text3">
              Weekly plan % complete
            </div>
            <div className="text-[13px] text-text2">{weekly.percentComplete}%</div>
          </div>
          <div className="h-[6px] w-full overflow-hidden rounded-[3px] bg-bg4">
            <div
              className="h-full rounded-[3px] bg-gradient-to-r from-violet to-rose transition-[width] duration-500"
              style={{ width: `${weekly.percentComplete}%` }}
            />
          </div>
        </div>
      </div>

      {/* PLAN & REVIEW CTAs */}
      <div className="anim-d3 mb-8 grid grid-cols-2 gap-[14px]">
        {ctas.map(({ title, desc, icon: Icon, variant, href }) => (
          <Link
            key={title}
            href={href}
            className="flex items-center gap-4 rounded-[16px] border-[.5px] border-border bg-bg2 px-6 py-[22px] shadow-card transition-colors duration-200 hover:border-[rgba(123,110,200,.4)] hover:bg-bg3"
          >
            <div
              className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-violet-dim text-violet [&_svg]:size-[22px]"
            >
              <Icon />
            </div>
            <div>
              <div className="mb-[2px] text-[16px] text-text">{title}</div>
              <div className="text-[12px] text-text3">{desc}</div>
            </div>
          </Link>
        ))}
      </div>

      {/* SKILLS QUICK NAV */}
      <div className="anim-d4 mb-9 grid grid-cols-4 gap-[10px]">
        {quickNav.map(({ name, sub, icon: Icon, iconBg, iconColor, href }) => (
          <Link
            key={name}
            href={href}
            className="rounded-[14px] border-[.5px] border-border2 bg-bg2 p-4 transition duration-150 hover:-translate-y-[2px] hover:border-border hover:bg-bg3"
          >
            <div
              className={`mb-[10px] flex size-9 items-center justify-center rounded-[10px] [&_svg]:size-[18px] ${iconBg} ${iconColor}`}
            >
              <Icon />
            </div>
            <div className="mb-[2px] text-[13px] text-text">{name}</div>
            <div className="text-[10px] text-text3">{sub}</div>
          </Link>
        ))}
      </div>

    </main>
  );
}
