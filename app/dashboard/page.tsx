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
  btnCrimson,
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
    <StaggerContainer className="space-y-6">
      {/* =====================================================================
          EXECUTIVE ARCHITECTURAL HERO — OFFICIAL IELTS™ NOVA CDI SUITE
          ===================================================================== */}
      <StaggerItem>
        <div className="relative overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-2xs dark:border-zinc-800/90 dark:bg-[#111113]">
          {/* Surgical 2px Official IELTS Crimson Top Hairline */}
          <div className="h-[2px] w-full bg-[#C8102E]" />

          <div className="bg-grid-pattern grid grid-cols-1 gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-8">
              <div className="mb-3 flex flex-wrap items-center gap-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1.5 text-zinc-800 dark:text-zinc-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C8102E]" />
                  CAMBRIDGE CDI SIMULATOR
                </span>
                <span className="text-zinc-300 dark:text-zinc-700">/</span>
                <span>Listening · Reading · Writing</span>
              </div>

              <h1 className="text-3xl font-bold tracking-[-0.035em] text-zinc-950 sm:text-4xl dark:text-zinc-50">
                <span className="font-black text-[#C8102E]">IELTS</span>
                <sup className="ml-0.5 text-xs font-extrabold text-[#C8102E]">
                  TM
                </sup>{" "}
                Nova{" "}
                <span className="font-normal text-zinc-400 dark:text-zinc-500">
                  CDI Suite
                </span>
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-600 sm:text-[15px] dark:text-zinc-400">
                Haqiqiy Computer-Delivered IELTS (CDI) imtihon standarti:
                split-screen o&apos;qish muhiti, sinxron audio, matn ajratgich,
                avtomatik rasmiy Band hisoblash va har bir xato bo&apos;yicha
                chuqur akademik tahlil.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/dashboard/full-mock"
                  prefetch={true}
                  className={cn(btnPrimary, "px-5 py-2.5")}
                >
                  <Layers className="h-4 w-4 pointer-events-none" />
                  <span className="pointer-events-none">
                    To&apos;liq Full Mock (80 Savol)
                  </span>
                  <ArrowRight className="h-4 w-4 pointer-events-none" />
                </Link>
                <Link
                  href="/dashboard/practice"
                  prefetch={true}
                  className={cn(btnOutline, "px-5 py-2.5")}
                >
                  <BookOpen className="h-4 w-4 text-zinc-500 pointer-events-none" />
                  <span className="pointer-events-none">
                    Mock Testlar Markazi ({catalogTotal})
                  </span>
                </Link>
              </div>
            </div>

            {/* Right Architectural Telemetry Panel */}
            <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-zinc-200/80 bg-zinc-50/85 p-3.5 backdrop-blur-xs lg:col-span-4 dark:border-zinc-800 dark:bg-zinc-900/70">
              <div className="rounded-lg border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-[#111113]">
                <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {t.currentEst}
                </div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
                  {estBand !== null ? (
                    <AnimatedNumber value={estBand} decimals={1} />
                  ) : (
                    "—"
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-[#111113]">
                <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {t.targetBand}
                </div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#C8102E]">
                  <AnimatedNumber value={state.profile.targetBand} decimals={1} />
                </div>
              </div>

              <div className="rounded-lg border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-[#111113]">
                <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Testlar
                </div>
                <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-zinc-950 dark:text-zinc-50">
                  <AnimatedNumber value={state.attempts.length} />
                </div>
              </div>

              <div className="rounded-lg border border-zinc-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-[#111113]">
                <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Streak
                </div>
                <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-zinc-950 dark:text-zinc-50">
                  <AnimatedNumber value={streak.current} />
                  <span className="ml-1 font-sans text-xs font-normal text-zinc-500">
                    {navT.days}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </StaggerItem>

      {/* Whisper-Quiet Candidate Profile Strip */}
      {(candidateAge || localizedGoal) && (
        <StaggerItem>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-zinc-200/90 bg-white px-4 py-2.5 text-xs dark:border-zinc-800/90 dark:bg-[#111113]">
            <span className="inline-flex items-center gap-2 font-semibold text-zinc-950 dark:text-zinc-100">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C8102E]" />
              {candidateDisplayName}
            </span>
            {candidateAge && (
              <>
                <span className="text-zinc-300 dark:text-zinc-700">·</span>
                <span className="font-mono text-zinc-500 dark:text-zinc-400">
                  {candidateAge} {authT.yearsOld}
                </span>
              </>
            )}
            {localizedGoal && (
              <>
                <span className="text-zinc-300 dark:text-zinc-700">·</span>
                <span className="text-zinc-600 dark:text-zinc-300">
                  {localizedGoal}
                </span>
              </>
            )}
            {state.authUser?.email && (
              <span className="ml-auto font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
                {state.authUser.email}
              </span>
            )}
          </div>
        </StaggerItem>
      )}

      {/* 2-Column Row: Exam Countdown + Target Band */}
      <StaggerItem className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Exam Countdown */}
        <Card hoverLift className="flex h-full flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                  <Calendar className="h-4 w-4" />
                </span>
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  {t.countdownTitle}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setEditingDate((v) => !v)}
                className="text-xs font-medium text-zinc-600 underline-offset-4 transition-colors hover:text-zinc-950 hover:underline dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer"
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
                  <div className="mt-4 flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-2 dark:border-zinc-800 dark:bg-zinc-900">
                    <input
                      type="date"
                      value={state.profile.examDate ?? ""}
                      onChange={(e) => {
                        actions.setProfile({ examDate: e.target.value || null });
                        setEditingDate(false);
                      }}
                      className="flex-1 rounded-md border border-zinc-300 bg-white px-3 py-1.5 font-mono text-xs text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-400"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-5">
              {daysRemaining === null ? (
                <p className="text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {t.countdownUnset}
                </p>
              ) : daysRemaining > 0 ? (
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-4xl font-bold tracking-tight tabular-nums text-zinc-950 dark:text-zinc-50">
                      <AnimatedNumber value={daysRemaining} />
                    </span>
                    <span className="text-sm font-medium text-[#C8102E]">
                      {daysRemaining === 1 ? t.dayLeft : t.daysLeft}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                    {t.countdownDatePrefix} {state.profile.examDate}
                  </p>
                </div>
              ) : daysRemaining === 0 ? (
                <div className="font-mono text-xl font-bold text-[#C8102E]">
                  {t.examToday}
                </div>
              ) : (
                <div className="text-sm text-zinc-500 dark:text-zinc-400">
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
                className={cn(btnOutline, "w-full justify-center py-2 text-xs")}
              >
                <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                <span>{t.setDate}</span>
              </button>
            </div>
          )}
        </Card>

        {/* Target Band Score */}
        <Card hoverLift className="flex h-full flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                <Target className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  {t.targetTitle}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {t.targetSubtitle}
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-zinc-200/80 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/50">
                <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  {t.currentEst}
                </div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
                  {estBand !== null ? (
                    <AnimatedNumber value={estBand} decimals={1} />
                  ) : (
                    "—"
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-zinc-200/80 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/50">
                <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  {t.targetBand}
                </div>
                <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#C8102E]">
                  <AnimatedNumber value={state.profile.targetBand} decimals={1} />
                </div>
              </div>
            </div>

            {estBand !== null ? (
              <div className="mt-4">
                <ProgressBar value={estBand} max={state.profile.targetBand} />
              </div>
            ) : (
              <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
                {t.noBandYet}
              </p>
            )}
          </div>

          {/* Target Band Segmented Selector */}
          <div className="mt-4 flex flex-wrap items-center gap-1.5 pt-2">
            {TARGET_BANDS.map((b) => {
              const active = state.profile.targetBand === b;
              return (
                <button
                  key={b}
                  type="button"
                  onClick={() => actions.setProfile({ targetBand: b })}
                  className={cn(
                    "relative rounded-md px-2.5 py-1 font-mono text-xs font-medium tabular-nums transition-colors duration-150 cursor-pointer",
                    active
                      ? "text-white dark:text-zinc-950"
                      : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="home-target-band-pill"
                      transition={SPRING_SNAPPY}
                      className="pointer-events-none absolute inset-0 rounded-md bg-zinc-950 dark:bg-zinc-100"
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
      <StaggerItem className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card hoverLift className="flex flex-col justify-between p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950">
                <Layers className="h-5 w-5" />
              </div>
              <Badge tone="crimson" mono>
                80 SAVOL · 100 DAQ
              </Badge>
            </div>
            <h3 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-zinc-950 dark:text-zinc-50">
              To&apos;liq Full Mock Imtihoni
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              Listening (40 savol, 4 qism) va Reading (40 savol, 3 matn) ketma-ket
              rasmiy Cambridge CDI tartibida o&apos;tkaziladi. Matn belgilash,
              taymer va avtomatik umumiy Band hisoblanadi.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-zinc-200/70 dark:border-zinc-800/70">
            <Link
              href="/dashboard/full-mock"
              prefetch={true}
              className={cn(btnCrimson, "w-full py-2.5 text-xs")}
            >
              <span className="pointer-events-none">
                Full Mock Sahifasiga o&apos;tish
              </span>
              <ArrowRight className="pointer-events-none h-3.5 w-3.5" />
            </Link>
          </div>
        </Card>

        <Card hoverLift className="flex flex-col justify-between p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100">
                <BookOpen className="h-5 w-5" />
              </div>
              <Badge tone="neutral" mono>
                {catalogTotal} TA RASMIY MOCK
              </Badge>
            </div>
            <h3 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-zinc-950 dark:text-zinc-50">
              Mock Testlar Katalogi
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              {listeningTotal} ta to&apos;liq Listening va {readingTotal} ta
              to&apos;liq Academic Reading alohida mashg&apos;ulot rejimi.
              Xohlagan testingizdan boshlang.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-zinc-200/70 dark:border-zinc-800/70">
            <Link
              href="/dashboard/practice"
              prefetch={true}
              className={cn(btnOutline, "w-full py-2.5 text-xs")}
            >
              <span className="pointer-events-none">
                Barcha {catalogTotal} ta Mock Testni ko&apos;rish
              </span>
              <ArrowRight className="pointer-events-none h-3.5 w-3.5 text-zinc-400" />
            </Link>
          </div>
        </Card>
      </StaggerItem>

      {/* Deep Analysis Banner */}
      <StaggerItem>
        <Card className="p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  Chuqur Savollar Tahlili va Tushuntirishlar
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  Har bir xato qilgan savolingiz uchun matndan dalil, to&apos;g&apos;ri
                  javob izohi va Band dinamikasi statistikasi.
                </p>
              </div>
            </div>

            <Link
              href="/dashboard/results"
              prefetch={true}
              className={cn(btnPrimary, "shrink-0 px-4 py-2 text-xs")}
            >
              <span className="pointer-events-none">Natijalar va Tahlil</span>
              <ArrowRight className="pointer-events-none h-3.5 w-3.5" />
            </Link>
          </div>
        </Card>
      </StaggerItem>

      {/* Modules Row: Writing & Speaking */}
      <StaggerItem className="space-y-3">
        <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
          {t.upcomingHeading}
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            href="/writing"
            prefetch={true}
            className="group relative z-20 cursor-pointer flex items-center justify-between gap-4 rounded-xl border border-zinc-200/90 bg-white p-4 transition-colors hover:border-zinc-300 dark:border-zinc-800/90 dark:bg-[#111113] dark:hover:border-zinc-700"
          >
            <div className="pointer-events-none flex items-center gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
                <PenTool className="h-4 w-4" />
              </span>
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950 dark:text-zinc-100">
                  <span>{navT.writing}</span>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase text-[#C8102E]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#C8102E]" />
                    LIVE
                  </span>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {WRITING_TESTS.length} ta Writing to&apos;plam · Split-screen · AI baholash
                </p>
              </div>
            </div>
            <ArrowRight className="pointer-events-none h-4 w-4 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-zinc-900 dark:group-hover:text-zinc-100" />
          </Link>

          <Card className="flex items-center justify-between gap-4 p-4 opacity-75">
            <div className="flex items-center gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-500">
                <Mic className="h-4 w-4" />
              </span>
              <div>
                <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {navT.speaking}
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {t.speakingDesc}
                </p>
              </div>
            </div>
            <Badge tone="neutral" mono>
              {navT.soon}
            </Badge>
          </Card>
        </div>
      </StaggerItem>

      {/* Recent Examination Attempts */}
      <StaggerItem className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            {t.recentHeading}
          </h2>
          {state.attempts.length > 0 && (
            <Link
              href="/dashboard/results"
              prefetch={true}
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <span>{DICT[state.lang].nav.results}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {state.attempts.length === 0 ? (
          <Card className="p-6 text-sm text-zinc-500 dark:text-zinc-400">
            {t.noAttempts}
          </Card>
        ) : (
          <Card className="divide-y divide-zinc-200/80 overflow-hidden dark:divide-zinc-800/80">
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
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 text-sm transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-900/40"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                      {att.skill === "listening" ? (
                        <Headphones className="h-4 w-4" />
                      ) : (
                        <BookOpen className="h-4 w-4" />
                      )}
                    </span>
                    <div>
                      <div className="text-sm font-medium text-zinc-950 dark:text-zinc-100">
                        {meta?.titleEn ?? att.testId}
                      </div>
                      <div className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                        {dt} · {formatDuration(att.timeSpentSec)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-medium tabular-nums text-zinc-600 dark:text-zinc-400">
                      {att.rawScore} / {att.total}
                    </span>
                    <Badge tone="crimson" mono className="px-2 py-0.5 text-xs">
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
