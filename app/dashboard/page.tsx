"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Calendar,
  Flame,
  Headphones,
  Layers,
  Mic,
  PenTool,
  Target,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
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
  btnWhite,
  Card,
  ProgressBar,
} from "@/components/ui";
import { DICT } from "@/lib/i18n";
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

const UZ_MONTHS = [
  "Yanvar",
  "Fevral",
  "Mart",
  "Aprel",
  "May",
  "Iyun",
  "Iyul",
  "Avgust",
  "Sentabr",
  "Oktabr",
  "Noyabr",
  "Dekabr",
];
const UZ_DAYS = [
  "Yakshanba",
  "Dushanba",
  "Seshanba",
  "Chorshanba",
  "Payshanba",
  "Juma",
  "Shanba",
];

export default function DashboardHomePage() {
  const state = useAppState();
  const t = DICT[state.lang].home;
  const navT = DICT[state.lang].nav;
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
      : state.authUser?.name || "Nomzod";

  const firstName = candidateDisplayName.trim().split(/\s+/)[0] || "Nomzod";

  const todayFormatted = useMemo(() => {
    const now = new Date();
    return `${now.getDate()} ${UZ_MONTHS[now.getMonth()]} ${now.getFullYear()}, ${UZ_DAYS[now.getDay()]}`;
  }, []);

  return (
    <StaggerContainer className="space-y-6">
      {/* =====================================================================
          CLEAN DESKTOP GREETING + PRIMARY LAUNCH CTA
          ===================================================================== */}
      <StaggerItem>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.025em] text-zinc-950 sm:text-[28px] dark:text-white">
              Xush kelibsiz, {firstName}
            </h1>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              {todayFormatted}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/dashboard/full-mock"
              prefetch={true}
              className={cn(btnPrimary, "px-4 py-2 text-xs sm:text-sm")}
            >
              <Layers className="h-4 w-4 pointer-events-none" />
              <span className="pointer-events-none">
                To&apos;liq Full Mockni Boshlash
              </span>
              <ArrowRight className="h-4 w-4 pointer-events-none" />
            </Link>
            <Link
              href="/dashboard/practice"
              prefetch={true}
              className={cn(btnOutline, "px-4 py-2 text-xs sm:text-sm")}
            >
              <BookOpen className="h-4 w-4 text-zinc-400 pointer-events-none" />
              <span className="pointer-events-none">
                Mock Testlar ({catalogTotal})
              </span>
            </Link>
          </div>
        </div>
      </StaggerItem>

      {/* =====================================================================
          COMPACT SINGLE-ROW HORIZONTAL STATUS STRIP (ZERO DUPLICATION)
          ===================================================================== */}
      <StaggerItem>
        <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-zinc-200/80 bg-zinc-50 px-4 py-2.5 text-xs dark:border-white/[0.06] dark:bg-[#16161A]">
          <span className="inline-flex items-center gap-2 rounded-lg bg-white px-2.5 py-1 font-medium text-zinc-700 ring-1 ring-zinc-200/80 dark:bg-white/[0.04] dark:text-zinc-300 dark:ring-white/[0.06]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span>Joriy Band:</span>
            <span className="font-semibold tabular-nums text-zinc-950 dark:text-white">
              {estBand !== null ? estBand.toFixed(1) : "—"}
            </span>
          </span>

          <span className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-2.5 py-1 font-medium text-blue-700 ring-1 ring-blue-200/70 dark:bg-blue-500/12 dark:text-blue-300 dark:ring-blue-500/20">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
            <span>Maqsad Band:</span>
            <span className="font-semibold tabular-nums">
              {state.profile.targetBand.toFixed(1)}
            </span>
          </span>

          <span className="inline-flex items-center gap-2 rounded-lg bg-white px-2.5 py-1 font-medium text-zinc-700 ring-1 ring-zinc-200/80 dark:bg-white/[0.04] dark:text-zinc-300 dark:ring-white/[0.06]">
            <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />
            <span>Topshirilgan testlar:</span>
            <span className="font-semibold tabular-nums text-zinc-950 dark:text-white">
              <AnimatedNumber value={state.attempts.length} />
            </span>
          </span>

          <span className="inline-flex items-center gap-2 rounded-lg bg-white px-2.5 py-1 font-medium text-zinc-700 ring-1 ring-zinc-200/80 dark:bg-white/[0.04] dark:text-zinc-300 dark:ring-white/[0.06]">
            <Flame className="h-3.5 w-3.5 text-amber-500" />
            <span>Kunlik streak:</span>
            <span className="font-semibold tabular-nums text-zinc-950 dark:text-white">
              {streak.current} {navT.days}
            </span>
          </span>
        </div>
      </StaggerItem>

      {/* =====================================================================
          2-PORTAL CORE HUBS: FULL MOCK + PRACTICE CATALOG
          ===================================================================== */}
      <StaggerItem className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card hoverLift className="flex flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                <Layers className="h-5 w-5" />
              </span>
              <Badge tone="blue" mono>
                80 savol · 100 daq
              </Badge>
            </div>
            <h2 className="mt-4 text-base font-semibold tracking-tight text-zinc-950 dark:text-white">
              To&apos;liq Full Mock Imtihoni
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
              Listening (40 savol) va Academic Reading (40 savol) ketma-ket
              rasmiy Cambridge CDI tartibida, taymer va avtomatik Band bilan.
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-zinc-200/70 dark:border-white/[0.06]">
            <Link
              href="/dashboard/full-mock"
              prefetch={true}
              className={cn(btnWhite, "w-full py-2.5 text-xs sm:text-sm")}
            >
              <span className="pointer-events-none">
                Full Mock Sahifasiga o&apos;tish
              </span>
              <ArrowRight className="pointer-events-none h-4 w-4" />
            </Link>
          </div>
        </Card>

        <Card hoverLift className="flex flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700 dark:bg-white/[0.06] dark:text-zinc-200">
                <BookOpen className="h-5 w-5" />
              </span>
              <Badge tone="neutral" mono>
                {catalogTotal} ta mock
              </Badge>
            </div>
            <h2 className="mt-4 text-base font-semibold tracking-tight text-zinc-950 dark:text-white">
              Mock Testlar Katalogi
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
              {listeningTotal} ta Listening va {readingTotal} ta Academic
              Reading alohida mashg&apos;ulot rejimi. Istalgan testdan boshlang.
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-zinc-200/70 dark:border-white/[0.06]">
            <Link
              href="/dashboard/practice"
              prefetch={true}
              className={cn(btnOutline, "w-full py-2.5 text-xs sm:text-sm")}
            >
              <span className="pointer-events-none">
                Barcha {catalogTotal} ta testni ko&apos;rish
              </span>
              <ArrowRight className="pointer-events-none h-4 w-4 text-zinc-400" />
            </Link>
          </div>
        </Card>
      </StaggerItem>

      {/* =====================================================================
          PLANNING ROW: EXAM DATE + TARGET BAND SELECTOR (ZERO DUPLICATE BUTTONS)
          ===================================================================== */}
      <StaggerItem className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Exam Countdown (Single Clean Action Trigger) */}
        <Card hoverLift className="flex flex-col justify-between p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700 dark:bg-white/[0.06] dark:text-zinc-300">
                <Calendar className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                  {t.countdownTitle}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {daysRemaining === null
                    ? "Imtihon sanangizni belgilang"
                    : daysRemaining > 0
                      ? `${daysRemaining} ${daysRemaining === 1 ? t.dayLeft : t.daysLeft} · ${state.profile.examDate}`
                      : daysRemaining === 0
                        ? t.examToday
                        : `${t.examPassed} (${state.profile.examDate})`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setEditingDate((v) => !v)}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-white/[0.08] dark:bg-[#1C1C21] dark:text-zinc-200 dark:hover:bg-[#25252C] cursor-pointer"
            >
              {editingDate
                ? "Yopish"
                : state.profile.examDate
                  ? t.changeDate
                  : t.setDate}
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
                <div className="mt-4">
                  <input
                    type="date"
                    value={state.profile.examDate ?? ""}
                    onChange={(e) => {
                      actions.setProfile({ examDate: e.target.value || null });
                      setEditingDate(false);
                    }}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-900 outline-none focus:border-blue-500 dark:border-white/[0.1] dark:bg-[#111114] dark:text-white"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>

        {/* Target Band Quick Selector (Single Compact Control) */}
        <Card hoverLift className="flex flex-col justify-between p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                <Target className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                  {t.targetBand} sozlamasi
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {estBand !== null
                    ? `Hozirgi daraja: ${estBand.toFixed(1)} / ${state.profile.targetBand.toFixed(1)}`
                    : "Maqsadli ballni tanlang"}
                </p>
              </div>
            </div>
          </div>

          {estBand !== null && (
            <div className="mt-3">
              <ProgressBar value={estBand} max={state.profile.targetBand} />
            </div>
          )}

          <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
            {TARGET_BANDS.map((b) => {
              const active = state.profile.targetBand === b;
              return (
                <button
                  key={b}
                  type="button"
                  onClick={() => actions.setProfile({ targetBand: b })}
                  className={cn(
                    "relative rounded-lg px-2.5 py-1 text-xs font-medium tabular-nums transition-colors cursor-pointer",
                    active
                      ? "text-white"
                      : "border border-zinc-200/80 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-950 dark:border-white/[0.07] dark:bg-[#111114] dark:text-zinc-400 dark:hover:text-white"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="home-target-band-pill"
                      transition={SPRING_SNAPPY}
                      className="pointer-events-none absolute inset-0 rounded-lg bg-blue-600"
                    />
                  )}
                  <span className="relative z-10">{b.toFixed(1)}</span>
                </button>
              );
            })}
          </div>
        </Card>
      </StaggerItem>

      {/* =====================================================================
          ANALYTICS + MODULES ROW
          ===================================================================== */}
      <StaggerItem className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Link
          href="/dashboard/results"
          prefetch={true}
          className="group relative z-20 flex flex-col justify-between rounded-xl border border-zinc-200/80 bg-[#FAFAFA] p-5 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-white/[0.07] dark:bg-[#16161A] dark:hover:border-white/[0.13] dark:hover:bg-[#1C1C21]"
        >
          <div className="pointer-events-none flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <BarChart3 className="h-4 w-4" />
            </span>
            <ArrowRight className="h-4 w-4 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-zinc-900 dark:group-hover:text-white" />
          </div>
          <div className="pointer-events-none mt-4">
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
              Natijalar va Xatolar Tahlili
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              Har bir savol bo&apos;yicha tushuntirish va Band dinamikasi.
            </p>
          </div>
        </Link>

        <Link
          href="/writing"
          prefetch={true}
          className="group relative z-20 flex flex-col justify-between rounded-xl border border-zinc-200/80 bg-[#FAFAFA] p-5 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-white/[0.07] dark:bg-[#16161A] dark:hover:border-white/[0.13] dark:hover:bg-[#1C1C21]"
        >
          <div className="pointer-events-none flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <PenTool className="h-4 w-4" />
            </span>
            <Badge tone="blue">Faol</Badge>
          </div>
          <div className="pointer-events-none mt-4">
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
              {navT.writing} · AI Baholash
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              {WRITING_TESTS.length} ta to&apos;plam · Split-screen · Task 1 &amp; 2.
            </p>
          </div>
        </Link>

        <Card className="flex flex-col justify-between p-5 opacity-70">
          <div className="flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500 dark:bg-white/[0.06] dark:text-zinc-400">
              <Mic className="h-4 w-4" />
            </span>
            <Badge tone="neutral">{navT.soon}</Badge>
          </div>
          <div className="mt-4">
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
              {navT.speaking}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              {t.speakingDesc}
            </p>
          </div>
        </Card>
      </StaggerItem>

      {/* =====================================================================
          RECENT ATTEMPTS
          ===================================================================== */}
      <StaggerItem className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-950 dark:text-white">
            {t.recentHeading}
          </h2>
          {state.attempts.length > 0 && (
            <Link
              href="/dashboard/results"
              prefetch={true}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400"
            >
              <span>{DICT[state.lang].nav.results}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {state.attempts.length === 0 ? (
          <Card className="p-5 text-sm text-zinc-500 dark:text-zinc-400">
            {t.noAttempts}
          </Card>
        ) : (
          <Card className="divide-y divide-zinc-200/70 overflow-hidden dark:divide-white/[0.06]">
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
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 text-sm transition-colors hover:bg-zinc-100/60 dark:hover:bg-white/[0.03]"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                      {att.skill === "listening" ? (
                        <Headphones className="h-4 w-4" />
                      ) : (
                        <BookOpen className="h-4 w-4" />
                      )}
                    </span>
                    <div>
                      <div className="text-sm font-medium text-zinc-950 dark:text-white">
                        {meta?.titleEn ?? att.testId}
                      </div>
                      <div className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                        {dt} · {formatDuration(att.timeSpentSec)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium tabular-nums text-zinc-500 dark:text-zinc-400">
                      {att.rawScore} / {att.total}
                    </span>
                    <Badge tone="blue" mono>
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
