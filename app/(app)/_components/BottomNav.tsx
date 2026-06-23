"use client";

import type { ComponentType, SVGProps } from "react";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  HomeIcon,
  GridIcon,
  LayersIcon,
  UserIcon,
  ReadingIcon,
  ListeningIcon,
  WritingIcon,
  SpeakingIcon,
  CalendarIcon,
  BookmarkIcon,
  SettingsIcon,
  LogOutIcon,
  ChevronUpIcon,
} from "./icons";
import { signOut } from "@/app/(auth)/_actions/auth";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;
type MenuItem = { label: string; icon: Icon; href: string; badge?: string };

const skillsMenu: MenuItem[] = [
  { label: "Reading", icon: ReadingIcon, href: "/reading" },
  { label: "Listening", icon: ListeningIcon, href: "/listening" },
  { label: "Writing", icon: WritingIcon, href: "/writing" },
  { label: "Speaking", icon: SpeakingIcon, href: "/speaking" },
];

const practiceMenu = (wordsBadge: number): MenuItem[] => [
  {
    label: "Vocabulary",
    icon: LayersIcon,
    href: "/words",
    badge: wordsBadge > 0 ? String(wordsBadge) : undefined,
  },
  { label: "Planner", icon: CalendarIcon, href: "/planner" },
  { label: "Review", icon: BookmarkIcon, href: "/review" },
];

function isActiveHref(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function MenuPanel({
  items,
  pathname,
  onNavigate,
}: {
  items: MenuItem[];
  pathname: string;
  onNavigate: () => void;
}) {
  return (
    <div className="flex flex-col gap-px">
      {items.map(({ label, icon: ItemIcon, href, badge }) => {
        const active = isActiveHref(pathname, href);
        return (
          <Link
            key={label}
            href={href}
            onClick={onNavigate}
            className={[
              "flex items-center gap-[10px] rounded-[10px] px-3 py-[9px] text-[13px] transition-colors duration-150",
              "[&_svg]:size-[17px] [&_svg]:shrink-0",
              active
                ? "bg-violet-dim text-text [&_svg]:opacity-100"
                : "text-text2 [&_svg]:opacity-70 hover:bg-bg4 hover:text-text",
            ].join(" ")}
          >
            <ItemIcon />
            {label}
            {badge && (
              <span className="ml-auto rounded-[20px] border-[.5px] border-rose-line bg-rose-dim px-[7px] py-px text-[10px] text-rose">
                {badge}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}

function ProfilePanel({
  userName,
  userLevel,
  pathname,
  onNavigate,
}: {
  userName: string;
  userLevel: string;
  pathname: string;
  onNavigate: () => void;
}) {
  const initial = userName.charAt(0).toUpperCase() || "K";
  const settingsActive = isActiveHref(pathname, "/settings");
  return (
    <div className="flex flex-col gap-px">
      <div className="mb-1 flex items-center gap-[10px] border-b-[.5px] border-border2 px-3 pb-3 pt-1">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-violet text-[13px] font-bold text-white">
          {initial}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] text-text">{userName}</div>
          <div className="text-[10px] text-text3">{userLevel} learner</div>
        </div>
      </div>
      <Link
        href="/settings"
        onClick={onNavigate}
        className={[
          "flex items-center gap-[10px] rounded-[10px] px-3 py-[9px] text-[13px] transition-colors duration-150",
          "[&_svg]:size-[17px] [&_svg]:shrink-0",
          settingsActive
            ? "bg-violet-dim text-text [&_svg]:opacity-100"
            : "text-text2 [&_svg]:opacity-70 hover:bg-bg4 hover:text-text",
        ].join(" ")}
      >
        <SettingsIcon />
        Settings
      </Link>
      <form action={signOut}>
        <button
          type="submit"
          className="flex w-full items-center gap-[10px] rounded-[10px] px-3 py-[9px] text-[13px] text-text2 transition-colors duration-150 hover:bg-bg4 hover:text-rose [&_svg]:size-[17px] [&_svg]:shrink-0 [&_svg]:opacity-70 hover:[&_svg]:opacity-100"
        >
          <LogOutIcon />
          Sign out
        </button>
      </form>
    </div>
  );
}

type Tab = {
  key: string;
  label: string;
  icon: Icon;
  href?: string;
  menu?: boolean;
};

const tabs: Tab[] = [
  { key: "home", label: "Home", icon: HomeIcon, href: "/" },
  { key: "skills", label: "Skills", icon: GridIcon, menu: true },
  { key: "practice", label: "Practice", icon: LayersIcon, menu: true },
  { key: "profile", label: "Profile", icon: UserIcon, menu: true },
];

export default function BottomNav({
  userName,
  userLevel,
  wordsBadge,
}: {
  userName: string;
  userLevel: string;
  wordsBadge: number;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpen(null);
      }
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const skillsActive = skillsMenu.some((i) => isActiveHref(pathname, i.href));
  const practiceItems = practiceMenu(wordsBadge);
  const practiceActive = practiceItems.some((i) => isActiveHref(pathname, i.href));

  const isTabActive = (tab: Tab) => {
    if (open === tab.key) return true;
    if (tab.key === "home") return pathname === "/";
    if (tab.key === "skills") return skillsActive;
    if (tab.key === "practice") return practiceActive;
    if (tab.key === "profile") return isActiveHref(pathname, "/settings");
    return false;
  };

  return (
    <div
      ref={navRef}
      className="fixed bottom-6 left-1/2 z-[100] -translate-x-1/2"
    >
      {open && (
        <div className="absolute bottom-[calc(100%+10px)] left-1/2 w-[230px] -translate-x-1/2 rounded-[16px] border-[.5px] border-border bg-bg2 p-[6px] shadow-card">
          {open === "skills" && (
            <MenuPanel
              items={skillsMenu}
              pathname={pathname}
              onNavigate={() => setOpen(null)}
            />
          )}
          {open === "practice" && (
            <MenuPanel
              items={practiceItems}
              pathname={pathname}
              onNavigate={() => setOpen(null)}
            />
          )}
          {open === "profile" && (
            <ProfilePanel
              userName={userName}
              userLevel={userLevel}
              pathname={pathname}
              onNavigate={() => setOpen(null)}
            />
          )}
        </div>
      )}

      <nav className="flex gap-1 rounded-[22px] border-[.5px] border-border bg-bg2 px-3 py-2 shadow-card">
        {tabs.map((tab) => {
          const { key, label, icon: TabIcon, href, menu } = tab;
          const active = isTabActive(tab);
          const className = [
            "relative flex items-center gap-[7px] rounded-[14px] px-[14px] py-2 text-[12px] transition-colors duration-150",
            "[&_svg]:size-[18px]",
            active
              ? "bg-bg4 text-navy after:absolute after:-bottom-[9px] after:left-1/2 after:h-[2px] after:w-[22px] after:-translate-x-1/2 after:rounded-[2px_2px_0_0] after:bg-rose after:shadow-[0_0_8px_1px_rgba(212,120,154,.4)] after:content-['']"
              : "text-text3 hover:text-text2",
          ].join(" ");

          if (menu) {
            return (
              <button
                key={key}
                type="button"
                onClick={() => setOpen((v) => (v === key ? null : key))}
                aria-expanded={open === key}
                className={className}
              >
                <TabIcon />
                {label}
                <ChevronUpIcon
                  className={[
                    "!size-[12px] opacity-50 transition-transform duration-200",
                    open === key ? "" : "rotate-180",
                  ].join(" ")}
                />
              </button>
            );
          }

          return (
            <Link
              key={key}
              href={href!}
              onClick={() => setOpen(null)}
              className={className}
            >
              <TabIcon />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
