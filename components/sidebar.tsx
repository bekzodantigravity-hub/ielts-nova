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
  PanelLeftClose,
  PanelLeftOpen,
  PenTool,
  Settings,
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

  return (
    <div className="flex h-full flex-col overflow-hidden bg-white dark:bg-[#0F172A]">
      {/* Brand Header (64px) */}
      <div
        className={cn(
          "shrink-0 flex h-16 items-center border-b border-slate-200/80 px-5 dark:border-white/[0.08]",
          compact ? "justify-center px-2" : "justify-between"
        )}
      >
        <BrandLogo compact={compact} href="/dashboard" />
        {!isMobile && !compact && onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={t.collapse}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-white/[0.06] dark:hover:text-slate-200 cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
        {isMobile && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.06] cursor-pointer"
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
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-blue-200 hover:text-blue-600 dark:border-white/10 dark:bg-[#151F32] dark:text-slate-300 cursor-pointer"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Navigation Body */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain select-none px-3.5 py-5 space-y-6">
        {/* Primary Menu */}
        <div>
          {!compact && (
            <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-400 dark:text-slate-500">
              {t.menu}
            </div>
          )}
          <nav className="space-y-1">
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
                    "group relative z-20 cursor-pointer flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition-all duration-150",
                    compact && "justify-center px-2",
                    active
                      ? "bg-blue-50 font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-400"
                      : "font-medium text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-slate-100"
                  )}
                >
                  {active && (
                    <span className="pointer-events-none absolute top-2 bottom-2 left-0 w-[3px] rounded-r-full bg-blue-600 dark:bg-blue-400" />
                  )}
                  <Icon
                    className={cn(
                      "pointer-events-none relative z-10 h-[18px] w-[18px] shrink-0 transition-colors",
                      active
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300"
                    )}
                  />
                  {!compact && (
                    <>
                      <span className="pointer-events-none relative z-10 flex-1 truncate">
                        {item.label}
                      </span>
                      {item.count !== undefined && (
                        <span
                          className={cn(
                            "pointer-events-none relative z-10 text-xs tabular-nums",
                            active
                              ? "font-semibold text-blue-600 dark:text-blue-400"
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
            <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-400 dark:text-slate-500">
              {t.modules}
            </div>
          )}
          <nav className="space-y-1">
            {moduleNav.map((item) => {
              const Icon = item.icon;
              if (!item.enabled) {
                return (
                  <div
                    key={item.label}
                    title={compact ? `${item.label} (${item.soonLabel})` : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2 text-[14px] text-slate-400 select-none dark:text-slate-600",
                      compact && "justify-center px-2"
                    )}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0 opacity-50" />
                    {!compact && (
                      <>
                        <span className="flex-1 truncate">{item.label}</span>
                        <span className="text-[11px] font-medium text-slate-400 dark:text-slate-600">
                          {item.soonLabel}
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
                    "group relative z-20 cursor-pointer flex items-center gap-3 rounded-xl px-3 py-2 text-[14px] transition-all duration-150",
                    compact && "justify-center px-2",
                    active
                      ? "bg-blue-50 font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-400"
                      : "font-medium text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-slate-100"
                  )}
                >
                  {active && (
                    <span className="pointer-events-none absolute top-2 bottom-2 left-0 w-[3px] rounded-r-full bg-blue-600 dark:bg-blue-400" />
                  )}
                  <Icon
                    className={cn(
                      "pointer-events-none relative z-10 h-[18px] w-[18px] shrink-0 transition-colors",
                      active
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300"
                    )}
                  />
                  {!compact && (
                    <>
                      <span className="pointer-events-none relative z-10 flex-1 truncate">
                        {item.label}
                      </span>
                      {item.count !== undefined && (
                        <span
                          className={cn(
                            "pointer-events-none relative z-10 text-xs tabular-nums",
                            active
                              ? "font-semibold text-blue-600 dark:text-blue-400"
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

        {/* Bottom Compact Activity Card + Settings */}
        <div className="pt-4 border-t border-slate-200/80 dark:border-white/[0.08] space-y-2 pb-6">
          {!compact ? (
            <Link
              href="/dashboard/streak"
              prefetch={true}
              className="relative z-20 block rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 transition-all duration-150 hover:border-blue-200 hover:bg-blue-50/40 dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:border-blue-500/30 cursor-pointer"
            >
              <div className="pointer-events-none flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <Flame
                    className={cn(
                      "h-3.5 w-3.5",
                      streak.activeToday
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-slate-400 dark:text-slate-500"
                    )}
                  />
                  {t.dailyStreak}
                </span>
                <span className="text-xs font-medium tabular-nums text-slate-400 dark:text-slate-500">
                  {streak.todayCount}/{state.profile.dailyGoal}
                </span>
              </div>

              <div className="pointer-events-none mt-2 flex items-baseline justify-between">
                <span className="text-base font-bold tabular-nums text-slate-900 dark:text-slate-50">
                  <AnimatedNumber value={streak.current} />{" "}
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {t.days}
                  </span>
                </span>
                {streak.activeToday && (
                  <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                    {t.active}
                  </span>
                )}
              </div>

              <div className="pointer-events-none">
                <ProgressBar
                  value={streak.todayCount}
                  max={state.profile.dailyGoal}
                  className="mt-2.5 h-1.5"
                />
              </div>
            </Link>
          ) : (
            <Link
              href="/dashboard/streak"
              prefetch={true}
              title={`${t.dailyStreak}: ${streak.current} ${t.days}`}
              className="relative z-20 flex h-10 w-full items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50 text-blue-600 hover:border-blue-200 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-blue-400 cursor-pointer"
            >
              <Flame className="pointer-events-none h-4 w-4" />
            </Link>
          )}

          <Link
            href="/dashboard/settings"
            prefetch={true}
            title={compact ? t.settings : undefined}
            className={cn(
              "relative z-20 cursor-pointer flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition-all duration-150",
              compact && "justify-center px-2",
              isActive("/dashboard/settings")
                ? "bg-blue-50 font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-400"
                : "font-medium text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-slate-100"
            )}
          >
            {isActive("/dashboard/settings") && (
              <span className="pointer-events-none absolute top-2 bottom-2 left-0 w-[3px] rounded-r-full bg-blue-600 dark:bg-blue-400" />
            )}
            <Settings
              className={cn(
                "pointer-events-none relative z-10 h-[18px] w-[18px] shrink-0",
                isActive("/dashboard/settings")
                  ? "text-blue-600 dark:text-blue-400"
                  : "text-slate-400 dark:text-slate-500"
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
