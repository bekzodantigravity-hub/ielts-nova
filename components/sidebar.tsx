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
    <div className="flex h-full flex-col overflow-hidden bg-[#F4F3EF] text-[#5C5952] dark:bg-[#161615] dark:text-[#A8A49B]">
      {/* Mobile Drawer Header */}
      {isMobile && (
        <div className="flex h-[52px] shrink-0 items-center justify-between border-b border-[#E7E5DF] px-4 dark:border-[#262522]">
          <BrandLogo href="/dashboard" />
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#78746C] hover:bg-black/[0.05] hover:text-[#181715] dark:text-[#9E9A90] dark:hover:bg-white/[0.06] dark:hover:text-[#F5F4F0] cursor-pointer"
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
            <div className="mb-1.5 px-2.5 text-[11px] font-medium text-[#8C887F] dark:text-[#78746C]">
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
                    "group relative z-20 cursor-pointer flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] transition-all duration-150",
                    compact && "justify-center px-2",
                    active
                      ? "bg-white font-medium text-[#181715] shadow-[0_1px_2px_rgba(24,23,21,0.06)] ring-1 ring-[#E7E5DF] dark:bg-[#272623] dark:text-[#F5F4F0] dark:shadow-none dark:ring-[#35332E]"
                      : "font-normal text-[#5C5952] hover:bg-black/[0.04] hover:text-[#181715] dark:text-[#A8A49B] dark:hover:bg-white/[0.04] dark:hover:text-[#F5F4F0]"
                  )}
                >
                  <Icon
                    className={cn(
                      "pointer-events-none h-4 w-4 shrink-0 transition-colors",
                      active
                        ? "text-[#181715] dark:text-[#F5F4F0]"
                        : "text-[#8C887F] group-hover:text-[#47443E] dark:text-[#78746C] dark:group-hover:text-[#D1CDC4]"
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
                              ? "text-[#615E57] dark:text-[#C4C0B7]"
                              : "text-[#949087] dark:text-[#78746C]"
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
            <div className="mb-1.5 px-2.5 text-[11px] font-medium text-[#8C887F] dark:text-[#78746C]">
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
                      "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] text-[#A6A29A] select-none dark:text-[#5C5952]",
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
                    "group relative z-20 cursor-pointer flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] transition-all duration-150",
                    compact && "justify-center px-2",
                    active
                      ? "bg-white font-medium text-[#181715] shadow-[0_1px_2px_rgba(24,23,21,0.06)] ring-1 ring-[#E7E5DF] dark:bg-[#272623] dark:text-[#F5F4F0] dark:shadow-none dark:ring-[#35332E]"
                      : "font-normal text-[#5C5952] hover:bg-black/[0.04] hover:text-[#181715] dark:text-[#A8A49B] dark:hover:bg-white/[0.04] dark:hover:text-[#F5F4F0]"
                  )}
                >
                  <Icon
                    className={cn(
                      "pointer-events-none h-4 w-4 shrink-0 transition-colors",
                      active
                        ? "text-[#181715] dark:text-[#F5F4F0]"
                        : "text-[#8C887F] group-hover:text-[#47443E] dark:text-[#78746C] dark:group-hover:text-[#D1CDC4]"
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
                              ? "text-[#615E57] dark:text-[#C4C0B7]"
                              : "text-[#949087] dark:text-[#78746C]"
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
      <div className="shrink-0 space-y-1.5 border-t border-[#E7E5DF] px-3 py-3 dark:border-[#262522]">
        {!compact ? (
          <Link
            href="/dashboard/streak"
            prefetch={true}
            className="relative z-20 block rounded-xl border border-[#E7E5DF] bg-white/80 p-3 transition-colors hover:border-[#D6D3CB] hover:bg-white dark:border-[#2C2B28] dark:bg-[#1E1D1B] dark:hover:border-[#3A3833] cursor-pointer"
          >
            <div className="pointer-events-none flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#47443E] dark:text-[#C4C0B7]">
                <Flame
                  className={cn(
                    "h-3.5 w-3.5",
                    streak.activeToday
                      ? "text-[#B91C1C] dark:text-[#E05263]"
                      : "text-[#8C887F] dark:text-[#78746C]"
                  )}
                />
                {t.dailyStreak}
              </span>
              <span className="text-[11px] tabular-nums text-[#8C887F] dark:text-[#78746C]">
                {streak.todayCount}/{state.profile.dailyGoal}
              </span>
            </div>

            <div className="pointer-events-none mt-1.5 flex items-baseline justify-between">
              <span className="text-sm font-semibold tabular-nums text-[#181715] dark:text-[#F5F4F0]">
                <AnimatedNumber value={streak.current} />{" "}
                <span className="text-xs font-normal text-[#7D7970] dark:text-[#8A867E]">
                  {t.days}
                </span>
              </span>
              {streak.activeToday && (
                <span className="text-[10px] font-medium text-[#B91C1C] dark:text-[#E05263]">
                  {t.active}
                </span>
              )}
            </div>

            <div className="pointer-events-none mt-2 h-1 w-full overflow-hidden rounded-full bg-[#E7E5DF] dark:bg-[#2E2D2A]">
              <div
                style={{ width: `${dailyPct}%` }}
                className="h-full rounded-full bg-[#1F1E1C] transition-all duration-300 dark:bg-[#EFECE6]"
              />
            </div>
          </Link>
        ) : (
          <Link
            href="/dashboard/streak"
            prefetch={true}
            title={`${t.dailyStreak}: ${streak.current} ${t.days}`}
            className="relative z-20 flex h-9 w-full items-center justify-center rounded-lg border border-[#E7E5DF] bg-white text-[#5C5952] hover:text-[#181715] dark:border-[#2C2B28] dark:bg-[#1E1D1B] dark:text-[#A8A49B] dark:hover:text-[#F5F4F0] cursor-pointer"
          >
            <Flame className="pointer-events-none h-4 w-4" />
          </Link>
        )}

        <Link
          href="/dashboard/settings"
          prefetch={true}
          title={compact ? t.settings : undefined}
          className={cn(
            "relative z-20 cursor-pointer flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] transition-all",
            compact && "justify-center px-2",
            isActive("/dashboard/settings")
              ? "bg-white font-medium text-[#181715] shadow-[0_1px_2px_rgba(24,23,21,0.06)] ring-1 ring-[#E7E5DF] dark:bg-[#272623] dark:text-[#F5F4F0] dark:shadow-none dark:ring-[#35332E]"
              : "font-normal text-[#5C5952] hover:bg-black/[0.04] hover:text-[#181715] dark:text-[#A8A49B] dark:hover:bg-white/[0.04] dark:hover:text-[#F5F4F0]"
          )}
        >
          <Settings
            className={cn(
              "pointer-events-none h-4 w-4 shrink-0",
              isActive("/dashboard/settings")
                ? "text-[#181715] dark:text-[#F5F4F0]"
                : "text-[#8C887F] dark:text-[#78746C]"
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
