"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Calendar,
  Headphones,
  Layers,
  Mic,
  PenTool,
  Sparkles,
  Target,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AnimatedNumber,
  SPRING_SNAPPY,
  StaggerContainer,
  StaggerItem,
} from "@/components/motion";
import {
  Badge,
  btnOutline,
  btnPrimary,
  Card,
  ProgressBar,
} from "@/components/ui";
import { DICT, translateGoal } from "@/lib/i18n";
import {
  type CustomPracticeSummary,
  getArchivedPracticeTests,
} from "@/lib/practice-local-store";
import {
  actions,
  computeStreak,
  overallEstimatedBand,
  useAppState,
} from "@/lib/store";
import { OFFICIAL_TESTS, TEST_BY_ID } from "@/lib/tests-registry";
import { cn, daysUntil, formatDuration } from "@/lib/utils";
import { WRITING_TESTS } from "@/lib/writing-tests";

const TARGET_BANDS = [6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0];

export default function DashboardHomePage() {
  const state = useAppState();
  const t = DICT[state.lang].home;
  const navT = DICT[state.lang].nav;
  const authT = DICT[state.lang].auth;
  const [editingDate, setEditingDate] = useState(false);
  const [customCounts, setCustomCounts] = useState({ listening: 0, reading: 0 });

  useEffect(() => {
    let active = true;
    const localList = getArchivedPracticeTests();
    const calc = (list: Array<{ id: string; skill: string }>) => {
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
    if (localList.length > 0) setCustomCounts(calc(localList));
    fetch("/api/practice-tests", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { ok?: boolean; tests?: CustomPracticeSummary[] }) => {
        if (!active || !data.ok || !Array.isArray(data.tests)) return;
        setCustomCounts(calc([...data.tests, ...localList]));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const listeningTotal =
    OFFICIAL_TESTS.filter((x) => x.skill === "listening").length +
    customCounts.listening;
  const readingTotal =
    OFFICIAL_TESTS.filter((x) => x.skill === "reading").length +
    customCounts.reading;
  const catalogTotal = listeningTotal + readingTotal;

  const estBand = overallEstimatedBand(state);
  const daysRemaining = daysUntil(state.profile.examDate);
  const streak = computeStreak(state.activity);

  const candidateDisplayName =
    state.profile.name && state.profile.name !== "Candidate"
      ? state.profile.name
      : state.authUser?.name || state.profile.name;

  const candidateAge =
    state.profile.age ||
    (state.profile.birthYear
      ? new Date().getFullYear() - state.profile.birthYear
      : null);

  const localizedGoal = state.profile.goal
    ? translateGoal(state.profile.goal, state.lang)
    : null;

  return (
    <StaggerContainer className="space-y-7">
      {/* =====================================================================
          EXECUTIVE HERO CARD — CLEAN WHITE + ROYAL INDIGO TELEMETRY PANEL
          ===================================================================== */}
      <StaggerItem>
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_rgba(15,23,42,0.04)] dark:border-white/[0.08] dark:bg-[#111827] dark:shadow-none">
          <div className="grid grid-cols-1 gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Computer-Delivered IELTS Simulyatori</span>
              </div>

              <h1 className="text-2xl font-bold tracking-[-0.025em] text-slate-900 sm:text-3xl lg:text-[34px] lg:leading-[1.15] dark:text-slate-50">
                Xush kelibsiz,{" "}
                <span className="text-blue-600 dark:text-blue-400">
                  {candidateDisplayName?.split(" ")[0] || "Nomzod"}
                </span>
              </h1>

              <p className="mt-3 max-w-xl text-[14.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                Haqiqiy Cambridge CDI imtihon muhiti: split-screen o&apos;qish,
                sinxron audio, matn ajratgich, avtomatik Band hisoblash va
                har bir xato bo&apos;yicha batafsil akademik tahlil.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/dashboard/full-mock"
                  prefetch={true}
                  className={cn(btnPrimary, "px-5 py-2.5")}
                >
                  <Layers className="h-4 w-4 pointer-events-none" />
                  <span className="pointer-events-none">
                    To&apos;liq Full Mock (80 savol)
                  </span>
                  <ArrowRight className="h-4 w-4 pointer-events-none" />
                </Link>
                <Link
                  href="/dashboard/practice"
                  prefetch={true}
                  className={cn(btnOutline, "px-5 py-2.5")}
                >
                  <BookOpen className="h-4 w-4 text-slate-400 pointer-events-none" />
                  <span className="pointer-events-none">
                    Mock Testlar ({catalogTotal})
                  </span>
                </Link>
              </div>
            </div>

            {/* Right Executive Metric Panel */}
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-blue-100/80 bg-gradient-to-br from-blue-50/70 via-slate-50/70 to-white p-4 lg:col-span-5 dark:border-white/[0.08] dark:from-blue-950/30 dark:via-[#151F32] dark:to-[#111827]">
              <div className="rounded-xl border border-slate-200/70 bg-white/95 p-3.5 dark:border-white/[0.08] dark:bg-[#0F172A]/80">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t.currentEst}
                </div>
                <div className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
                  {estBand !== null ? (
                    <AnimatedNumber value={estBand} decimals={1} />
                  ) : (
                    "—"
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-blue-200/70 bg-white/95 p-3.5 dark:border-blue-500/20 dark:bg-[#0F172A]/80">
                <div className="text-xs font-medium text-blue-600 dark:text-blue-400">
                  {t.targetBand}
                </div>
                <div className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums text-blue-600 dark:text-blue-400">
                  <AnimatedNumber value={state.profile.targetBand} decimals={1} />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/70 bg-white/95 p-3.5 dark:border-white/[0.08] dark:bg-[#0F172A]/80">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Topshirilgan testlar
                </div>
                <div className="mt-1.5 text-xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
                  <AnimatedNumber value={state.attempts.length} />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/70 bg-white/95 p-3.5 dark:border-white/[0.08] dark:bg-[#0F172A]/80">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Kunlik streak
                </div>
                <div className="mt-1.5 text-xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
                  <AnimatedNumber value={streak.current} />{" "}
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {navT.days}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </StaggerItem>

      {/* Clean Candidate Profile Strip */}
      {(candidateAge || localizedGoal) && (
        <StaggerItem>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-slate-200/80 bg-white px-5 py-3 text-xs shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-white/[0.08] dark:bg-[#111827]">
            <span className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
              <span className="h-2 w-2 rounded-full bg-blue-600 dark:bg-blue-400" />
              {candidateDisplayName}
            </span>
            {candidateAge && (
              <>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <span className="tabular-nums text-slate-500 dark:text-slate-400">
                  {candidateAge} {authT.yearsOld}
                </span>
              </>
            )}
            {localizedGoal && (
              <>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <span className="text-slate-600 dark:text-slate-300">
                  {localizedGoal}
                </span>
              </>
            )}
            {state.authUser?.email && (
              <span className="ml-auto text-xs text-slate-400 dark:text-slate-500">
                {state.authUser.email}
              </span>
            )}
          </div>
        </StaggerItem>
      )}

      {/* 2-Column Row: Exam Countdown + Target Band */}
      <StaggerItem className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card hoverLift className="flex h-full flex-col justify-between p-6">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                  <Calendar className="h-5 w-5" />
                </span>
                <h3 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                  {t.countdownTitle}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setEditingDate((v) => !v)}
                className="text-xs font-semibold text-blue-600 transition-colors hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 cursor-pointer"
              >
                {state.profile.examDate ? t.changeDate : t.setDate}
              </button>
            </div>

            <AnimatePresence>
              {editingDate && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50 p-2.5 dark:border-white/10 dark:bg-[#151F32]">
                    <input
                      type="date"
                      value={state.profile.examDate ?? ""}
                      onChange={(e) => {
                        actions.setProfile({ examDate: e.target.value || null });
                        setEditingDate(false);
                      }}
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-[#0B1120] dark:text-slate-100"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-5">
              {daysRemaining === null ? (
                <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  {t.countdownUnset}
                </p>
              ) : daysRemaining > 0 ? (
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
                      <AnimatedNumber value={daysRemaining} />
                    </span>
                    <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                      {daysRemaining === 1 ? t.dayLeft : t.daysLeft}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    {t.countdownDatePrefix} {state.profile.examDate}
                  </p>
                </div>
              ) : daysRemaining === 0 ? (
                <div className="text-xl font-bold text-blue-600 dark:text-blue-400">
                  {t.examToday}
                </div>
              ) : (
                <div className="text-sm text-slate-500 dark:text-slate-400">
                  {t.examPassed} ({state.profile.examDate})
                </div>
              )}
            </div>
          </div>

          {!state.profile.examDate && !editingDate && (
            <div className="mt-5">
              <button
                type="button"
                onClick={() => setEditingDate(true)}
                className={cn(btnOutline, "w-full justify-center py-2.5 text-xs")}
              >
                <Calendar className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                <span>{t.setDate}</span>
              </button>
            </div>
          )}
        </Card>

        {/* Target Band Card */}
        <Card hoverLift className="flex h-full flex-col justify-between p-6">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                <Target className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                  {t.targetTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.targetSubtitle}
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-white/[0.08] dark:bg-[#151F32]">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t.currentEst}
                </div>
                <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                  {estBand !== null ? (
                    <AnimatedNumber value={estBand} decimals={1} />
                  ) : (
                    "—"
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-blue-200/80 bg-blue-50/60 p-3.5 dark:border-blue-500/20 dark:bg-blue-500/10">
                <div className="text-xs font-medium text-blue-700 dark:text-blue-300">
                  {t.targetBand}
                </div>
                <div className="mt-1 text-2xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
                  <AnimatedNumber value={state.profile.targetBand} decimals={1} />
                </div>
              </div>
            </div>

            {estBand !== null ? (
              <div className="mt-4">
                <ProgressBar value={estBand} max={state.profile.targetBand} />
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                {t.noBandYet}
              </p>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-1.5">
            {TARGET_BANDS.map((b) => {
              const active = state.profile.targetBand === b;
              return (
                <button
                  key={b}
                  type="button"
                  onClick={() => actions.setProfile({ targetBand: b })}
                  className={cn(
                    "relative rounded-lg px-2.5 py-1.5 text-xs font-semibold tabular-nums transition-colors duration-150 cursor-pointer",
                    active
                      ? "text-white"
                      : "border border-slate-200/80 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700 dark:border-white/10 dark:bg-[#151F32] dark:text-slate-300 dark:hover:border-blue-500/30"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="home-target-band-pill"
                      transition={SPRING_SNAPPY}
                      className="pointer-events-none absolute inset-0 rounded-lg bg-blue-600 shadow-xs shadow-blue-600/20"
                    />
                  )}
                  <span className="relative z-10">{b.toFixed(1)}</span>
                </button>
              );
            })}
          </div>
        </Card>
      </StaggerItem>

      {/* 2-Portal Hubs: Full Mock + Practice Library */}
      <StaggerItem className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card hoverLift className="flex flex-col justify-between p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                <Layers className="h-5 w-5" />
              </div>
              <Badge tone="blue" mono>
                80 savol · 100 daq
              </Badge>
            </div>
            <h3 className="mt-4 text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              To&apos;liq Full Mock Imtihoni
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              Listening (40 savol, 4 qism) va Reading (40 savol, 3 matn) ketma-ket
              rasmiy Cambridge CDI tartibida o&apos;tkaziladi. Matn belgilash,
              taymer va avtomatik Band hisoblanadi.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-white/[0.06]">
            <Link
              href="/dashboard/full-mock"
              prefetch={true}
              className={cn(btnPrimary, "w-full py-2.5 text-sm")}
            >
              <span className="pointer-events-none">
                Full Mock Sahifasiga o&apos;tish
              </span>
              <ArrowRight className="pointer-events-none h-4 w-4" />
            </Link>
          </div>
        </Card>

        <Card hoverLift className="flex flex-col justify-between p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                <BookOpen className="h-5 w-5" />
              </div>
              <Badge tone="neutral" mono>
                {catalogTotal} ta rasmiy mock
              </Badge>
            </div>
            <h3 className="mt-4 text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              Mock Testlar Katalogi
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              {listeningTotal} ta to&apos;liq Listening va {readingTotal} ta
              to&apos;liq Academic Reading alohida mashg&apos;ulot rejimi.
              Istalgan testdan boshlang.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-white/[0.06]">
            <Link
              href="/dashboard/practice"
              prefetch={true}
              className={cn(btnOutline, "w-full py-2.5 text-sm")}
            >
              <span className="pointer-events-none">
                Barcha {catalogTotal} ta testni ko&apos;rish
              </span>
              <ArrowRight className="pointer-events-none h-4 w-4 text-slate-400" />
            </Link>
          </div>
        </Card>
      </StaggerItem>

      {/* Deep Analysis Banner */}
      <StaggerItem>
        <Card className="p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                  Chuqur Savollar Tahlili va Tushuntirishlar
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  Har bir xato qilgan savolingiz uchun matndan dalil, to&apos;g&apos;ri
                  javob izohi va Band dinamikasi statistikasi.
                </p>
              </div>
            </div>

            <Link
              href="/dashboard/results"
              prefetch={true}
              className={cn(btnPrimary, "shrink-0 px-5 py-2.5 text-sm")}
            >
              <span className="pointer-events-none">Natijalar tahlili</span>
              <ArrowRight className="pointer-events-none h-4 w-4" />
            </Link>
          </div>
        </Card>
      </StaggerItem>

      {/* Modules Row: Writing & Speaking */}
      <StaggerItem className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-slate-400 dark:text-slate-500">
          {t.upcomingHeading}
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            href="/writing"
            prefetch={true}
            className="group relative z-20 cursor-pointer flex items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 hover:border-blue-200 hover:shadow-md dark:border-white/[0.08] dark:bg-[#111827] dark:hover:border-blue-500/30"
          >
            <div className="pointer-events-none flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                <PenTool className="h-5 w-5" />
              </span>
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <span>{navT.writing}</span>
                  <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
                    Faol
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {WRITING_TESTS.length} ta to&apos;plam · Split-screen · AI baholash
                </p>
              </div>
            </div>
            <ArrowRight className="pointer-events-none h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600 dark:group-hover:text-blue-400" />
          </Link>

          <Card className="flex items-center justify-between gap-4 p-5 opacity-75">
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400">
                <Mic className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {navT.speaking}
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {t.speakingDesc}
                </p>
              </div>
            </div>
            <Badge tone="neutral">{navT.soon}</Badge>
          </Card>
        </div>
      </StaggerItem>

      {/* Recent Attempts */}
      <StaggerItem className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            {t.recentHeading}
          </h2>
          {state.attempts.length > 0 && (
            <Link
              href="/dashboard/results"
              prefetch={true}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              <span>{DICT[state.lang].nav.results}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {state.attempts.length === 0 ? (
          <Card className="p-6 text-sm text-slate-500 dark:text-slate-400">
            {t.noAttempts}
          </Card>
        ) : (
          <Card className="divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
            {state.attempts.slice(0, 5).map((att) => {
              const meta = TEST_BY_ID[att.testId];
              const dt = new Date(att.submittedAt).toLocaleString(
                state.lang === "ru"
                  ? "ru-RU"
                  : state.lang === "uz"
                    ? "uz-UZ"
                    : "en-GB",
                {
                  day: "2-digit",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                }
              );
              return (
                <div
                  key={att.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 text-sm transition-colors hover:bg-slate-50/80 dark:hover:bg-white/[0.02]"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                      {att.skill === "listening" ? (
                        <Headphones className="h-4 w-4" />
                      ) : (
                        <BookOpen className="h-4 w-4" />
                      )}
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {meta?.titleEn ?? att.testId}
                      </div>
                      <div className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {dt} · {formatDuration(att.timeSpentSec)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                      {att.rawScore} / {att.total}
                    </span>
                    <Badge tone="blue" mono className="px-2.5 py-1 text-xs font-semibold">
                      Band {att.band.toFixed(1)}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </Card>
        )}
      </StaggerItem>
    </StaggerContainer>
  );
}
