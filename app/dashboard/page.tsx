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
  btnSoft,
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

  const firstName =
    candidateDisplayName
      .replace(/\s*\([^)]*\)\s*/g, " ")
      .trim()
      .split(/\s+/)[0] || "Nomzod";

  const todayFormatted = useMemo(() => {
    const now = new Date();
    return `${now.getDate()} ${UZ_MONTHS[now.getMonth()]} ${now.getFullYear()}, ${UZ_DAYS[now.getDay()]}`;
  }, []);

  return (
    <StaggerContainer className="space-y-6">
      {/* =====================================================================
          GREETING + WARM AMBER / ROYAL BLUE PRIMARY CTA
          ===================================================================== */}
      <StaggerItem>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[var(--lt-text)] sm:text-[28px] dark:text-[var(--dt-text)]">
              Xush kelibsiz, {firstName}
            </h1>
            <p className="mt-1 text-sm text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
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
              <span className="pointer-events-none">Full Mock boshlash</span>
              <ArrowRight className="h-4 w-4 pointer-events-none" />
            </Link>
            <Link
              href="/dashboard/practice"
              prefetch={true}
              className={cn(btnOutline, "px-4 py-2 text-xs sm:text-sm")}
            >
              <BookOpen className="h-4 w-4 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-hover)] pointer-events-none" />
              <span className="pointer-events-none">
                Mock Testlar ({catalogTotal})
              </span>
            </Link>
          </div>
        </div>
      </StaggerItem>

      {/* =====================================================================
          FLEXIBLE SINGLE-ROW STATUS STRIP
          ===================================================================== */}
      <StaggerItem>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-[var(--lt-border-card)] bg-[var(--lt-surface)] px-4 py-3 text-xs shadow-[0_2px_8px_rgba(68,52,26,0.05)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:shadow-none">
          <div className="inline-flex items-center gap-2 text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
            <span className="h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />
            <span>Joriy Band</span>
            <span className="font-semibold tabular-nums text-emerald-800 dark:text-emerald-400">
              {estBand !== null ? estBand.toFixed(1) : "—"}
            </span>
          </div>

          <span className="hidden h-3.5 w-px bg-[var(--lt-border-card)] sm:inline-block dark:bg-[var(--dt-border-card)]" />

          <div className="inline-flex items-center gap-2 text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
            <span className="h-2 w-2 rounded-full bg-[var(--lt-accent)] dark:bg-[var(--dt-accent-hover)]" />
            <span>Maqsad Band</span>
            <span className="font-semibold tabular-nums text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">
              {state.profile.targetBand.toFixed(1)}
            </span>
          </div>

          <span className="hidden h-3.5 w-px bg-[var(--lt-border-card)] sm:inline-block dark:bg-[var(--dt-border-card)]" />

          <div className="inline-flex items-center gap-2 text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
            <span className="h-2 w-2 rounded-full bg-[#786D5B] dark:bg-sky-400" />
            <span>Topshirilgan testlar</span>
            <span className="font-semibold tabular-nums text-[var(--lt-text)] dark:text-[var(--dt-text)]">
              <AnimatedNumber value={state.attempts.length} />
            </span>
          </div>

          <span className="hidden h-3.5 w-px bg-[var(--lt-border-card)] sm:inline-block dark:bg-[var(--dt-border-card)]" />

          <div className="inline-flex items-center gap-1.5 text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
            <Flame className="h-3.5 w-3.5 text-[var(--lt-accent-text)] dark:text-amber-400" />
            <span>Kunlik streak</span>
            <span className="font-semibold tabular-nums text-[var(--lt-accent-soft-text)] dark:text-amber-400">
              {streak.current} {navT.days}
            </span>
          </div>
        </div>
      </StaggerItem>

      {/* =====================================================================
          2-PORTAL CORE HUBS
          ===================================================================== */}
      <StaggerItem className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card hoverLift className="flex flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--lt-accent-tint)] text-[var(--lt-accent-text)] dark:bg-[var(--dt-accent-tint)] dark:text-[var(--dt-accent-text)]">
                <Layers className="h-5 w-5" />
              </span>
              <Badge tone="blue" mono>
                80 savol · 100 daq
              </Badge>
            </div>
            <h2 className="mt-4 text-base font-semibold tracking-tight text-[var(--lt-text)] dark:text-[var(--dt-text)]">
              To&apos;liq Full Mock Imtihoni
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
              Listening (40 savol) va Academic Reading (40 savol) ketma-ket
              rasmiy Cambridge CDI tartibida, taymer va avtomatik Band bilan.
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-[var(--lt-border-card)]/80 dark:border-[var(--dt-border-card)]">
            <Link
              href="/dashboard/full-mock"
              prefetch={true}
              className={cn(btnSoft, "w-full py-2.5 text-xs sm:text-sm")}
            >
              <span className="pointer-events-none">
                Full Mock sahifasiga o&apos;tish
              </span>
              <ArrowRight className="pointer-events-none h-4 w-4 opacity-75" />
            </Link>
          </div>
        </Card>

        <Card hoverLift className="flex flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--lt-canvas)] text-[var(--lt-text-2)] dark:bg-[var(--dt-elevated)] dark:text-[var(--dt-accent-soft-text)]">
                <BookOpen className="h-5 w-5" />
              </span>
              <Badge tone="neutral" mono>
                {catalogTotal} ta mock
              </Badge>
            </div>
            <h2 className="mt-4 text-base font-semibold tracking-tight text-[var(--lt-text)] dark:text-[var(--dt-text)]">
              Mock Testlar Katalogi
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
              {listeningTotal} ta Listening va {readingTotal} ta Academic
              Reading alohida mashg&apos;ulot rejimi. Istalgan testdan boshlang.
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-[var(--lt-border-card)]/80 dark:border-[var(--dt-border-card)]">
            <Link
              href="/dashboard/practice"
              prefetch={true}
              className={cn(btnSoft, "w-full py-2.5 text-xs sm:text-sm")}
            >
              <span className="pointer-events-none">
                Barcha {catalogTotal} ta testni ko&apos;rish
              </span>
              <ArrowRight className="pointer-events-none h-4 w-4 opacity-75" />
            </Link>
          </div>
        </Card>
      </StaggerItem>

      {/* =====================================================================
          PLANNING ROW: EXAM DATE + TARGET BAND SELECTOR
          ===================================================================== */}
      <StaggerItem className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card hoverLift className="flex flex-col justify-between p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--lt-accent-tint)] text-[var(--lt-accent-text)] dark:bg-amber-500/15 dark:text-amber-400">
                <Calendar className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                  {t.countdownTitle}
                </h3>
                <p className="text-xs text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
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
              className="rounded-lg border border-[var(--lt-border-well)] bg-[var(--lt-well)] px-3 py-1.5 text-xs font-medium text-[var(--lt-text-2)] transition-colors hover:border-[var(--lt-accent)]/60 hover:bg-[var(--lt-elevated-soft)] hover:text-[var(--lt-text)] dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-text-2)] dark:hover:border-[var(--dt-accent-hover)] dark:hover:bg-[var(--dt-elevated)] dark:hover:text-[var(--dt-text)] cursor-pointer"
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
                    className="w-full rounded-lg border border-[var(--lt-border-well)] bg-[var(--lt-well)] px-3 py-2 text-xs font-medium text-[var(--lt-text)] outline-none focus:border-[var(--lt-accent)] dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-text)] dark:focus:border-[var(--dt-accent-hover)]"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>

        <Card hoverLift className="flex flex-col justify-between p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--lt-accent-tint)] text-[var(--lt-accent-text)] dark:bg-[var(--dt-accent-tint)] dark:text-[var(--dt-accent-text)]">
              <Target className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                {t.targetBand} sozlamasi
              </h3>
              <p className="text-xs text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                {estBand !== null
                  ? `Hozirgi daraja: ${estBand.toFixed(1)} / ${state.profile.targetBand.toFixed(1)}`
                  : "Maqsadli ballni tanlang"}
              </p>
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
                      ? "text-[var(--lt-accent-fg)] dark:text-[var(--dt-accent-fg)]"
                      : "border border-[var(--lt-border-well)] bg-[var(--lt-well)] text-[var(--lt-text-2)] hover:border-[var(--lt-accent)]/60 hover:text-[var(--lt-text)] dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-muted)] dark:hover:border-[var(--dt-accent-hover)] dark:hover:text-[var(--dt-text)]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="home-target-band-pill"
                      transition={SPRING_SNAPPY}
                      className="pointer-events-none absolute inset-0 rounded-lg bg-[var(--lt-accent)] dark:bg-[var(--dt-accent)]"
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
          className="group relative z-20 flex flex-col justify-between rounded-xl border border-[var(--lt-border-card)] bg-[var(--lt-surface)] p-5 shadow-[0_2px_8px_rgba(68,52,26,0.05)] transition-all hover:border-[var(--lt-border-hover)] hover:shadow-[0_4px_14px_rgba(68,52,26,0.09)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:shadow-none dark:hover:border-[var(--dt-border-hover)] dark:hover:bg-[var(--dt-surface-hover)]"
        >
          <div className="pointer-events-none flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--lt-accent-tint)] text-[var(--lt-accent-text)] dark:bg-[var(--dt-accent-tint)] dark:text-[var(--dt-accent-text)]">
              <BarChart3 className="h-4 w-4" />
            </span>
            <ArrowRight className="h-4 w-4 text-[var(--lt-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--lt-accent)] dark:text-[var(--dt-muted)] dark:group-hover:text-[var(--dt-accent-text)]" />
          </div>
          <div className="pointer-events-none mt-4">
            <h3 className="text-sm font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
              Natijalar va Xatolar Tahlili
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
              Har bir savol bo&apos;yicha tushuntirish va Band dinamikasi.
            </p>
          </div>
        </Link>

        <Link
          href="/writing"
          prefetch={true}
          className="group relative z-20 flex flex-col justify-between rounded-xl border border-[var(--lt-border-card)] bg-[var(--lt-surface)] p-5 shadow-[0_2px_8px_rgba(68,52,26,0.05)] transition-all hover:border-[var(--lt-border-hover)] hover:shadow-[0_4px_14px_rgba(68,52,26,0.09)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:shadow-none dark:hover:border-[var(--dt-border-hover)] dark:hover:bg-[var(--dt-surface-hover)]"
        >
          <div className="pointer-events-none flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-700/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
              <PenTool className="h-4 w-4" />
            </span>
            <Badge tone="emerald">Faol</Badge>
          </div>
          <div className="pointer-events-none mt-4">
            <h3 className="text-sm font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
              {navT.writing} · AI Baholash
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
              {WRITING_TESTS.length} ta to&apos;plam · Split-screen · Task 1 &amp; 2.
            </p>
          </div>
        </Link>

        <Card className="flex flex-col justify-between p-5 opacity-80">
          <div className="flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--lt-canvas)] text-[var(--lt-muted)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-muted)]">
              <Mic className="h-4 w-4" />
            </span>
            <Badge tone="neutral">{navT.soon}</Badge>
          </div>
          <div className="mt-4">
            <h3 className="text-sm font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
              {navT.speaking}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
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
          <h2 className="text-sm font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
            {t.recentHeading}
          </h2>
          {state.attempts.length > 0 && (
            <Link
              href="/dashboard/results"
              prefetch={true}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--lt-accent-text)] hover:text-[var(--lt-accent-hover)] dark:text-[var(--dt-accent-text)] dark:hover:text-[#93C5FD]"
            >
              <span>{DICT[state.lang].nav.results}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {state.attempts.length === 0 ? (
          <Card className="p-5 text-sm text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
            {t.noAttempts}
          </Card>
        ) : (
          <Card className="divide-y divide-[#DCD2BC]/70 overflow-hidden dark:divide-[#243B5A]">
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
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 text-sm transition-colors hover:bg-[var(--lt-well)]/80 dark:hover:bg-[var(--dt-elevated)]/50"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--lt-accent-tint)] text-[var(--lt-accent-text)] dark:bg-[var(--dt-accent-tint)] dark:text-[var(--dt-accent-text)]">
                      {att.skill === "listening" ? (
                        <Headphones className="h-4 w-4" />
                      ) : (
                        <BookOpen className="h-4 w-4" />
                      )}
                    </span>
                    <div>
                      <div className="text-sm font-medium text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                        {meta?.titleEn ?? att.testId}
                      </div>
                      <div className="text-xs tabular-nums text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                        {dt} · {formatDuration(att.timeSpentSec)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium tabular-nums text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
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
