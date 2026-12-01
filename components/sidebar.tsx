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
    <div className="flex h-full flex-col overflow-hidden bg-[#09090B] text-zinc-300">
      {/* Mobile Drawer Header */}
      {isMobile && (
        <div className="flex h-[52px] shrink-0 items-center justify-between border-b border-white/[0.06] px-4">
          <BrandLogo onDark href="/dashboard" />
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* Navigation Body */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain select-none px-2.5 pt-2 pb-4 space-y-5">
        {/* Primary Menu */}
        <div>
          {!compact && (
            <div className="mb-1.5 px-2.5 text-[11px] font-medium text-zinc-500">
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
                      ? "bg-[#1C1C21] font-medium text-white"
                      : "font-normal text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                  )}
                >
                  <Icon
                    className={cn(
                      "pointer-events-none h-4 w-4 shrink-0 transition-colors",
                      active
                        ? "text-white"
                        : "text-zinc-500 group-hover:text-zinc-300"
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
                            active ? "text-zinc-300" : "text-zinc-500"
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
            <div className="mb-1.5 px-2.5 text-[11px] font-medium text-zinc-500">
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
                      "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] text-zinc-600 select-none",
                      compact && "justify-center px-2"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0 opacity-60" />
                    {!compact && (
                      <>
                        <span className="flex-1 truncate">{item.label}</span>
                        <span className="text-[10px] text-zinc-600">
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
                    "group relative z-20 cursor-pointer flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] transition-colors duration-150",
                    compact && "justify-center px-2",
                    active
                      ? "bg-[#1C1C21] font-medium text-white"
                      : "font-normal text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                  )}
                >
                  <Icon
                    className={cn(
                      "pointer-events-none h-4 w-4 shrink-0 transition-colors",
                      active
                        ? "text-white"
                        : "text-zinc-500 group-hover:text-zinc-300"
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
                            active ? "text-zinc-300" : "text-zinc-500"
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
      <div className="shrink-0 space-y-1.5 border-t border-white/[0.06] px-2.5 py-3">
        {!compact ? (
          <Link
            href="/dashboard/streak"
            prefetch={true}
            className="relative z-20 block rounded-xl border border-white/[0.06] bg-[#141417] p-3 transition-colors hover:border-white/[0.12] hover:bg-[#18181C] cursor-pointer"
          >
            <div className="pointer-events-none flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                <Flame
                  className={cn(
                    "h-3.5 w-3.5",
                    streak.activeToday ? "text-blue-400" : "text-zinc-500"
                  )}
                />
                {t.dailyStreak}
              </span>
              <span className="text-[11px] tabular-nums text-zinc-500">
                {streak.todayCount}/{state.profile.dailyGoal}
              </span>
            </div>

            <div className="pointer-events-none mt-1.5 flex items-baseline justify-between">
              <span className="text-sm font-semibold tabular-nums text-white">
                <AnimatedNumber value={streak.current} />{" "}
                <span className="text-xs font-normal text-zinc-500">
                  {t.days}
                </span>
              </span>
              {streak.activeToday && (
                <span className="text-[10px] font-medium text-blue-400">
                  {t.active}
                </span>
              )}
            </div>

            <div className="pointer-events-none mt-2 h-1 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                style={{ width: `${dailyPct}%` }}
                className="h-full rounded-full bg-blue-500 transition-all duration-300"
              />
            </div>
          </Link>
        ) : (
          <Link
            href="/dashboard/streak"
            prefetch={true}
            title={`${t.dailyStreak}: ${streak.current} ${t.days}`}
            className="relative z-20 flex h-9 w-full items-center justify-center rounded-lg bg-[#141417] text-zinc-400 hover:bg-[#1C1C21] hover:text-white cursor-pointer"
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
              ? "bg-[#1C1C21] font-medium text-white"
              : "font-normal text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
          )}
        >
          <Settings
            className={cn(
              "pointer-events-none h-4 w-4 shrink-0",
              isActive("/dashboard/settings") ? "text-white" : "text-zinc-500"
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
