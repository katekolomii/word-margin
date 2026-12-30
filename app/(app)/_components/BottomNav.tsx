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
    label: "Words",
    icon: LayersIcon,
    href: "/words",
    badge: wordsBadge > 0 ? String(wordsBadge) : undefined,
  },
  { label: "Planner", icon: CalendarIcon, href: "/planner" },
  { label: "Review", icon: BookmarkIcon, href: "/review" },
];

function isActiveHref(pathname: string, href: string) {
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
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
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
            className={[
              "flex items-center gap-3 min-h-11 rounded-md px-3 text-sm transition-colors duration-150",
              "[&_svg]:size-[18px] [&_svg]:shrink-0",
              active ? "bg-rose-dim font-bold text-rose" : "text-text2 hover:bg-bg3 hover:text-text",
            ].join(" ")}
          >
            <ItemIcon />
            {label}
            {badge && (
              <span className="ml-auto text-xs font-normal tabular-nums text-text3">
                {badge}
                <span className="sr-only"> saved</span>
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
      <div className="mb-1 flex items-center gap-3 border-b border-border2 px-3 pb-3 pt-2">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-bg3 text-base text-text">
          {initial}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-base text-text">{userName}</div>
          <div className="text-xs text-text3">{userLevel} learner</div>
        </div>
      </div>
      <Link
        href="/settings"
        aria-current={settingsActive ? "page" : undefined}
        onClick={onNavigate}
        className={[
          "flex items-center gap-3 min-h-11 rounded-md px-3 text-sm transition-colors duration-150",
          "[&_svg]:size-[18px] [&_svg]:shrink-0",
          settingsActive ? "bg-rose-dim font-bold text-rose" : "text-text2 hover:bg-bg3 hover:text-text",
        ].join(" ")}
      >
        <SettingsIcon />
        Settings
      </Link>
      <form action={signOut}>
        <button
          type="submit"
          className="flex w-full items-center gap-3 min-h-11 rounded-md px-3 text-sm text-text2 transition-colors duration-150 hover:bg-bg3 hover:text-rose [&_svg]:size-[18px] [&_svg]:shrink-0"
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
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(null);
      navRef.current?.querySelector<HTMLElement>(`[data-tab="${open}"]`)?.focus();
    };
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

  // Only the tab of the current page. An open list doesn't count.
  const isTabActive = (tab: Tab) => {
    if (tab.key === "home") return pathname === "/";
    if (tab.key === "skills") return skillsActive;
    if (tab.key === "practice") return practiceActive;
    if (tab.key === "profile") return isActiveHref(pathname, "/settings");
    return false;
  };

  // Rendered right after its button: above it on the screen, and next for Tab.
  // On phones the last list lines up with its button's right edge, to stay on screen.
  const panel = (
    <div
      id="nav-menu"
      className={`absolute bottom-[calc(100%+13px)] w-52 rounded-xl border border-border2 bg-bg2 p-1 shadow-float sm:left-1/2 sm:right-auto sm:w-60 sm:-translate-x-1/2 ${
        open === "profile" ? "right-0" : "left-1/2 -translate-x-1/2"
      }`}
    >
      {open === "skills" && (
        <MenuPanel items={skillsMenu} pathname={pathname} onNavigate={() => setOpen(null)} />
      )}
      {open === "practice" && (
        <MenuPanel items={practiceItems} pathname={pathname} onNavigate={() => setOpen(null)} />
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
  );

  return (
    <div
      ref={navRef}
      className="fixed bottom-[max(16px,env(safe-area-inset-bottom))] left-1/2 z-[100] -translate-x-1/2"
    >
      <nav
        aria-label="Main"
        className="flex gap-1 rounded-full border border-border2 bg-bg2 p-1 shadow-float"
      >
        {tabs.map((tab) => {
          const { key, label, icon: TabIcon, href, menu } = tab;
          const active = isTabActive(tab);
          const className = [
            "flex min-h-12 min-w-[68px] flex-col items-center justify-center gap-1 rounded-full px-2 text-xs transition-colors duration-150",
            "sm:min-h-11 sm:min-w-0 sm:flex-row sm:gap-2 sm:px-4 sm:text-sm",
            "[&_svg]:size-[18px]",
            active ? "bg-rose-dim font-bold text-rose" : "text-text2 hover:bg-bg3 hover:text-text",
            open === key ? "ring-1 ring-inset ring-rose" : "",
          ].join(" ");

          if (menu) {
            return (
              <div key={key} className="relative">
                <button
                  type="button"
                  data-tab={key}
                  onClick={() => setOpen((v) => (v === key ? null : key))}
                  aria-expanded={open === key}
                  aria-controls={open === key ? "nav-menu" : undefined}
                  className={className}
                >
                  <TabIcon />
                  {label}
                  <ChevronUpIcon
                    className={`!hidden !size-4 sm:!block ${open === key ? "rotate-180" : ""}`}
                  />
                </button>
                {open === key && panel}
              </div>
            );
          }

          return (
            <Link
              key={key}
              href={href!}
              aria-current={pathname === href ? "page" : undefined}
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
