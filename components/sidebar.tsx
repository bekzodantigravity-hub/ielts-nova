"use client";

import {
  BarChart3,
  BookOpen,
  FileText,
  Flame,
  Headphones,
  Layers,
  LayoutDashboard,
  Mic,
  PenTool,
  Settings,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/brand";
import { AnimatedNumber } from "@/components/motion";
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
  isMobile?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({
  collapsed = false,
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
    },
    {
      href: "/dashboard/practice",
      label: t.practice,
      icon: FileText,
      count: practiceCount,
    },
    {
      href: "/dashboard/results",
      label: t.results,
      icon: BarChart3,
      count: state.attempts.length > 0 ? state.attempts.length : undefined,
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
      count: listeningCount,
      enabled: true,
    },
    {
      href: "/dashboard/reading",
      label: t.reading,
      icon: BookOpen,
      count: readingCount,
      enabled: true,
    },
    {
      href: "/writing",
      label: t.writing,
      icon: PenTool,
      enabled: true,
    },
    {
      href: "#speaking-soon",
      label: t.speaking,
      icon: Mic,
      soonLabel: t.soon,
      enabled: false,
    },
  ];

  const isActive = (href: string, exact?: boolean) =>
    exact
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);

  const dailyPct = Math.max(
    0,
    Math.min(
      100,
      state.profile.dailyGoal > 0
        ? (streak.todayCount / state.profile.dailyGoal) * 100
        : 0
    )
  );

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#F1F3F6] text-slate-600 dark:bg-[#090A0F] dark:text-slate-400">
      {/* Mobile Drawer Header */}
      {isMobile && (
        <div className="flex h-[52px] shrink-0 items-center justify-between border-b border-[#E2E6EE] px-4 dark:border-white/[0.08]">
          <BrandLogo href="/dashboard" />
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-black/[0.05] hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.08] dark:hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* Navigation Body */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain select-none px-3 pt-2 pb-4 space-y-6">
        {/* Primary Menu */}
        <div>
          {!compact && (
            <div className="mb-1.5 px-2.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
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
                      ? "bg-blue-50 font-semibold text-blue-700 dark:bg-white/10 dark:text-white"
                      : "font-medium text-slate-600 hover:bg-black/[0.04] hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-slate-100"
                  )}
                >
                  <Icon
                    className={cn(
                      "pointer-events-none h-4 w-4 shrink-0 transition-colors",
                      active
                        ? "text-blue-600 dark:text-white"
                        : "text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300"
                    )}
                  />
                  {!compact && (
                    <>
                      <span className="pointer-events-none flex-1 truncate">
                        {item.label}
                      </span>
                      {item.count !== undefined && (
                        <span
                          className={cn(
                            "pointer-events-none text-[11px] tabular-nums",
                            active
                              ? "text-blue-600 dark:text-slate-200"
                              : "text-slate-400 dark:text-slate-500"
                          )}
                        >
                          {item.count}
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
            <div className="mb-1.5 px-2.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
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
                    title={compact ? `${item.label} (${item.soonLabel})` : undefined}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] text-slate-400 select-none dark:text-slate-600",
                      compact && "justify-center px-2"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0 opacity-60" />
                    {!compact && (
                      <>
                        <span className="flex-1 truncate">{item.label}</span>
                        <span className="text-[10px]">{item.soonLabel}</span>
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
                      ? "bg-blue-50 font-semibold text-blue-700 dark:bg-white/10 dark:text-white"
                      : "font-medium text-slate-600 hover:bg-black/[0.04] hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-slate-100"
                  )}
                >
                  <Icon
                    className={cn(
                      "pointer-events-none h-4 w-4 shrink-0 transition-colors",
                      active
                        ? "text-blue-600 dark:text-white"
                        : "text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300"
                    )}
                  />
                  {!compact && (
                    <>
                      <span className="pointer-events-none flex-1 truncate">
                        {item.label}
                      </span>
                      {item.count !== undefined && (
                        <span
                          className={cn(
                            "pointer-events-none text-[11px] tabular-nums",
                            active
                              ? "text-blue-600 dark:text-slate-200"
                              : "text-slate-400 dark:text-slate-500"
                          )}
                        >
                          {item.count}
                        </span>
                      )}
                    </>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Bottom Compact Daily Activity + Settings */}
      <div className="shrink-0 space-y-1.5 border-t border-[#E2E6EE] px-3 py-3 dark:border-white/[0.08]">
        {!compact ? (
          <Link
            href="/dashboard/streak"
            prefetch={true}
            className="relative z-20 block rounded-xl border border-[#E2E6EE] bg-white p-3 shadow-2xs transition-colors hover:border-blue-200 dark:border-white/[0.08] dark:bg-[#161922] dark:shadow-none dark:hover:border-white/[0.14] cursor-pointer"
          >
            <div className="pointer-events-none flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                <Flame
                  className={cn(
                    "h-3.5 w-3.5",
                    streak.activeToday ? "text-amber-500" : "text-slate-400"
                  )}
                />
                {t.dailyStreak}
              </span>
              <span className="text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                {streak.todayCount}/{state.profile.dailyGoal}
              </span>
            </div>

            <div className="pointer-events-none mt-1.5 flex items-baseline justify-between">
              <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                <AnimatedNumber value={streak.current} />{" "}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  {t.days}
                </span>
              </span>
              {streak.activeToday && (
                <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  {t.active}
                </span>
              )}
            </div>

            <div className="pointer-events-none mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
              <div
                style={{ width: `${dailyPct}%` }}
                className="h-full rounded-full bg-[#1D4ED8] transition-all duration-300 dark:bg-[#2563EB]"
              />
            </div>
          </Link>
        ) : (
          <Link
            href="/dashboard/streak"
            prefetch={true}
            title={`${t.dailyStreak}: ${streak.current} ${t.days}`}
            className="relative z-20 flex h-9 w-full items-center justify-center rounded-lg border border-[#E2E6EE] bg-white text-amber-500 hover:border-blue-200 dark:border-white/[0.08] dark:bg-[#161922] cursor-pointer"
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
              ? "bg-blue-50 font-semibold text-blue-700 dark:bg-white/10 dark:text-white"
              : "font-medium text-slate-600 hover:bg-black/[0.04] hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-slate-100"
          )}
        >
          <Settings
            className={cn(
              "pointer-events-none h-4 w-4 shrink-0",
              isActive("/dashboard/settings")
                ? "text-blue-600 dark:text-white"
                : "text-slate-400 dark:text-slate-500"
            )}
          />
          {!compact && (
            <span className="pointer-events-none">{t.settings}</span>
          )}
        </Link>
      </div>
    </div>
  );
}
