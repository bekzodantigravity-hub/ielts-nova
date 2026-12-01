"use client";

import {
  BarChart3,
  BookOpen,
  FileText,
  Flame,
  Headphones,
  LayoutDashboard,
  Mic,
  PanelLeftClose,
  PanelLeftOpen,
  PenTool,
  Settings,
  Layers,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/brand";
import { AnimatedNumber } from "@/components/motion";
import { ProgressBar } from "@/components/ui";
import { DICT, type Lang } from "@/lib/i18n";
import {
  type CustomPracticeSummary,
  getArchivedPracticeTests,
} from "@/lib/practice-local-store";
import { computeStreak, useAppState } from "@/lib/store";
import { OFFICIAL_TESTS } from "@/lib/tests-registry";
import { cn } from "@/lib/utils";

interface SidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  isMobile?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({
  collapsed = false,
  onToggleCollapse,
  isMobile = false,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const state = useAppState();
  const lang: Lang = state.lang;
  const t = DICT[lang].nav;
  const streak = computeStreak(state.activity);
  const compact = !isMobile && collapsed;

  const [customCounts, setCustomCounts] = useState({ listening: 0, reading: 0 });

  useEffect(() => {
    let active = true;
    const localList = getArchivedPracticeTests();
    const calcCounts = (list: Array<{ id: string; skill: string }>) => {
      const seen = new Map<string, string>();
      for (const item of list) seen.set(item.id, item.skill);
      let l = 0;
      let r = 0;
      for (const sk of seen.values()) {
        if (sk === "listening") l++;
        else if (sk === "reading") r++;
      }
      return { listening: l, reading: r };
    };

    if (localList.length > 0) {
      setCustomCounts(calcCounts(localList));
    }

    fetch("/api/practice-tests", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { ok?: boolean; tests?: CustomPracticeSummary[] }) => {
        if (!active || !data.ok || !Array.isArray(data.tests)) return;
        setCustomCounts(calcCounts([...data.tests, ...localList]));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [pathname]);

  const listeningCount =
    OFFICIAL_TESTS.filter((test) => test.skill === "listening").length +
    customCounts.listening;
  const readingCount =
    OFFICIAL_TESTS.filter((test) => test.skill === "reading").length +
    customCounts.reading;
  const practiceCount = listeningCount + readingCount;

  const primaryNav = [
    {
      href: "/dashboard",
      label: t.home,
      icon: LayoutDashboard,
      exact: true,
    },
    {
      href: "/dashboard/full-mock",
      label: t.fullMock || "To'liq Full Mock",
      icon: Layers,
      badge: "80Q",
    },
    {
      href: "/dashboard/practice",
      label: t.practice,
      icon: FileText,
      badge: String(practiceCount),
    },
    {
      href: "/dashboard/results",
      label: t.results,
      icon: BarChart3,
      badge: state.attempts.length > 0 ? String(state.attempts.length) : undefined,
    },
    {
      href: "/dashboard/streak",
      label: t.streak,
      icon: Flame,
    },
  ];

  const moduleNav = [
    {
      href: "/dashboard/listening",
      label: t.listening,
      icon: Headphones,
      meta: String(listeningCount),
      enabled: true,
    },
    {
      href: "/dashboard/reading",
      label: t.reading,
      icon: BookOpen,
      meta: String(readingCount),
      enabled: true,
    },
    {
      href: "/writing",
      label: t.writing,
      icon: PenTool,
      meta: "AI",
      enabled: true,
    },
    {
      href: "#speaking-soon",
      label: t.speaking,
      icon: Mic,
      meta: t.soon,
      enabled: false,
    },
  ];

  const isActive = (href: string, exact?: boolean) =>
    exact
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex h-full flex-col overflow-hidden bg-white dark:bg-[#111113]">
      {/* Top Brand Header */}
      <div
        className={cn(
          "shrink-0 flex h-16 items-center border-b border-zinc-200/80 px-4 dark:border-zinc-800/80",
          compact ? "justify-center px-2" : "justify-between"
        )}
      >
        <BrandLogo compact={compact} href="/dashboard" subtitle="CDI SUITE" />
        {!isMobile && !compact && onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={t.collapse}
            className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
        {isMobile && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {compact && !isMobile && onToggleCollapse && (
        <div className="flex justify-center pt-3 shrink-0">
          <button
            type="button"
            onClick={onToggleCollapse}
            title={t.expand}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 cursor-pointer"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Scrollable Navigation Body */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain select-none px-3 py-4 space-y-6">
        {/* Primary Menu */}
        <div>
          {!compact && (
            <div className="mb-2 px-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400 dark:text-zinc-500">
              {t.menu}
            </div>
          )}
          <nav className="space-y-0.5">
            {primaryNav.map((item) => {
              const active = isActive(item.href, item.exact);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  title={compact ? item.label : undefined}
                  className={cn(
                    "group relative z-20 cursor-pointer flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] transition-colors duration-150",
                    compact && "justify-center px-2",
                    active
                      ? "bg-zinc-100/95 font-semibold text-zinc-950 dark:bg-zinc-800/80 dark:text-zinc-50"
                      : "font-medium text-zinc-600 hover:bg-zinc-100/60 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                  )}
                >
                  {active && (
                    <span className="pointer-events-none absolute top-1.5 bottom-1.5 left-0 w-[2.5px] rounded-r-full bg-[#C8102E]" />
                  )}
                  <Icon
                    className={cn(
                      "pointer-events-none relative z-10 h-4 w-4 shrink-0 transition-colors duration-150",
                      active
                        ? "text-zinc-950 dark:text-zinc-50"
                        : "text-zinc-400 group-hover:text-zinc-700 dark:text-zinc-500 dark:group-hover:text-zinc-200"
                    )}
                  />
                  {!compact && (
                    <>
                      <span className="pointer-events-none relative z-10 flex-1 truncate">
                        {item.label}
                      </span>
                      {item.badge && (
                        <span
                          className={cn(
                            "pointer-events-none relative z-10 font-mono text-[11px] font-medium tabular-nums",
                            active
                              ? "text-zinc-900 dark:text-zinc-200"
                              : "text-zinc-400 dark:text-zinc-500"
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* IELTS Modules */}
        <div>
          {!compact && (
            <div className="mb-2 px-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400 dark:text-zinc-500">
              {t.modules}
            </div>
          )}
          <nav className="space-y-0.5">
            {moduleNav.map((item) => {
              const Icon = item.icon;
              if (!item.enabled) {
                return (
                  <div
                    key={item.label}
                    title={compact ? `${item.label} (${item.meta})` : undefined}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] text-zinc-400 select-none dark:text-zinc-600",
                      compact && "justify-center px-2"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0 opacity-50" />
                    {!compact && (
                      <>
                        <span className="flex-1 truncate">{item.label}</span>
                        <span className="font-mono text-[9px] uppercase tracking-wider text-zinc-400 dark:text-zinc-600">
                          {item.meta}
                        </span>
                      </>
                    )}
                  </div>
                );
              }

              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  title={compact ? item.label : undefined}
                  className={cn(
                    "group relative z-20 cursor-pointer flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] transition-colors duration-150",
                    compact && "justify-center px-2",
                    active
                      ? "bg-zinc-100/95 font-semibold text-zinc-950 dark:bg-zinc-800/80 dark:text-zinc-50"
                      : "font-medium text-zinc-600 hover:bg-zinc-100/60 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                  )}
                >
                  {active && (
                    <span className="pointer-events-none absolute top-1.5 bottom-1.5 left-0 w-[2.5px] rounded-r-full bg-[#C8102E]" />
                  )}
                  <Icon
                    className={cn(
                      "pointer-events-none relative z-10 h-4 w-4 shrink-0 transition-colors duration-150",
                      active
                        ? "text-zinc-950 dark:text-zinc-50"
                        : "text-zinc-400 group-hover:text-zinc-700 dark:text-zinc-500 dark:group-hover:text-zinc-200"
                    )}
                  />
                  {!compact && (
                    <>
                      <span className="pointer-events-none relative z-10 flex-1 truncate">
                        {item.label}
                      </span>
                      <span
                        className={cn(
                          "pointer-events-none relative z-10 font-mono text-[11px] font-medium tabular-nums",
                          active
                            ? "text-zinc-900 dark:text-zinc-200"
                            : "text-zinc-400 dark:text-zinc-500"
                        )}
                      >
                        {item.meta}
                      </span>
                    </>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Streak Widget + Settings */}
        <div className="pt-4 border-t border-zinc-200/80 dark:border-zinc-800/80 space-y-2 pb-8">
          {!compact ? (
            <Link
              href="/dashboard/streak"
              prefetch={true}
              className="relative z-20 block rounded-lg border border-zinc-200/90 bg-zinc-50/70 p-3 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/50 dark:hover:border-zinc-700 cursor-pointer"
            >
              <div className="pointer-events-none flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  <Flame
                    className={cn(
                      "h-3.5 w-3.5",
                      streak.activeToday
                        ? "text-[#C8102E]"
                        : "text-zinc-400 dark:text-zinc-500"
                    )}
                  />
                  {t.dailyStreak}
                </span>
                <span
                  className={cn(
                    "font-mono text-[10px] font-semibold uppercase tracking-wider",
                    streak.activeToday
                      ? "text-[#C8102E]"
                      : "text-zinc-400 dark:text-zinc-500"
                  )}
                >
                  {streak.activeToday ? t.active : "—"}
                </span>
              </div>

              <div className="pointer-events-none mt-2 flex items-baseline justify-between">
                <span className="font-mono text-sm font-semibold tabular-nums text-zinc-950 dark:text-zinc-50">
                  <AnimatedNumber value={streak.current} />{" "}
                  <span className="font-sans text-xs font-normal text-zinc-500 dark:text-zinc-400">
                    {t.days}
                  </span>
                </span>
                <span className="font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                  {streak.todayCount}/{state.profile.dailyGoal}
                </span>
              </div>

              <div className="pointer-events-none">
                <ProgressBar
                  value={streak.todayCount}
                  max={state.profile.dailyGoal}
                  className="mt-2 h-1"
                />
              </div>
            </Link>
          ) : (
            <Link
              href="/dashboard/streak"
              prefetch={true}
              title={`${t.dailyStreak}: ${streak.current} ${t.days}`}
              className="relative z-20 flex h-9 w-full items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 cursor-pointer"
            >
              <Flame className="pointer-events-none h-4 w-4" />
            </Link>
          )}

          <Link
            href="/dashboard/settings"
            prefetch={true}
            title={compact ? t.settings : undefined}
            className={cn(
              "relative z-20 cursor-pointer flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] transition-colors",
              compact && "justify-center px-2",
              isActive("/dashboard/settings")
                ? "bg-zinc-100/95 font-semibold text-zinc-950 dark:bg-zinc-800/80 dark:text-zinc-50"
                : "font-medium text-zinc-600 hover:bg-zinc-100/60 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
            )}
          >
            {isActive("/dashboard/settings") && (
              <span className="pointer-events-none absolute top-1.5 bottom-1.5 left-0 w-[2.5px] rounded-r-full bg-[#C8102E]" />
            )}
            <Settings
              className={cn(
                "pointer-events-none relative z-10 h-4 w-4 shrink-0 transition-colors duration-150",
                isActive("/dashboard/settings")
                  ? "text-zinc-950 dark:text-zinc-50"
                  : "text-zinc-400 dark:text-zinc-500"
              )}
            />
            {!compact && (
              <span className="pointer-events-none relative z-10">{t.settings}</span>
            )}
          </Link>
        </div>
      </div>
    </div>
  );
}
