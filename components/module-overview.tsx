"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Headphones,
  Layers,
  Play,
  RotateCcw,
} from "lucide-react";
import Link from "next/link";
import { DICT } from "@/lib/i18n";
import {
  type CustomPracticeSummary,
  customSummaryToOfficialTest,
  getArchivedPracticeTests,
} from "@/lib/practice-local-store";
import { testSummary, useAppState } from "@/lib/store";
import {
  ActiveSkill,
  LISTENING_BAND_TABLE,
  OFFICIAL_TESTS,
  type OfficialTest,
  READING_BAND_TABLE,
  TEST_BY_ID,
  type TestId,
} from "@/lib/tests-registry";
import { cn, formatDuration } from "@/lib/utils";
import { AnimatedNumber, StaggerContainer, StaggerItem } from "./motion";
import { TestShareBar } from "./test-share-bar";
import {
  Badge,
  btnOutline,
  btnPrimary,
  Card,
  PageHeader,
  ProgressBar,
} from "./ui";

export function ModuleOverview({
  testId = "l-v5-t1",
  skill,
}: {
  testId?: TestId;
  skill?: ActiveSkill;
}) {
  const state = useAppState();
  const lang = state.lang;
  const t = DICT[lang].module;
  const tc = DICT[lang].testCard;

  const resolvedInitialTest = TEST_BY_ID[testId] || OFFICIAL_TESTS[0];
  const activeSkill = skill || resolvedInitialTest.skill;
  const [customTests, setCustomTests] = useState<OfficialTest[]>([]);

  useEffect(() => {
    if (activeSkill !== "listening" && activeSkill !== "reading") return;
    let active = true;
    const localList = getArchivedPracticeTests()
      .filter((item) => item.skill === activeSkill)
      .map(customSummaryToOfficialTest);
    if (localList.length > 0) setCustomTests(localList);

    fetch(`/api/practice-tests?skill=${activeSkill}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { ok?: boolean; tests?: CustomPracticeSummary[] }) => {
        if (!active || !data.ok || !Array.isArray(data.tests)) return;
        const byId = new Map<string, OfficialTest>();
        for (const item of data.tests) {
          byId.set(item.id, customSummaryToOfficialTest(item));
        }
        for (const l of localList) {
          if (!byId.has(l.id)) byId.set(l.id, l);
        }
        setCustomTests(Array.from(byId.values()));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [activeSkill]);

  const skillTests = useMemo(
    () => [
      ...customTests,
      ...OFFICIAL_TESTS.filter((x) => x.skill === activeSkill),
    ],
    [customTests, activeSkill]
  );

  const [currentId, setCurrentId] = useState<TestId>(testId);
  const test =
    skillTests.find((x) => x.id === currentId) ||
    TEST_BY_ID[currentId] ||
    skillTests[0] ||
    resolvedInitialTest;
  const summary = testSummary(state, test.id);
  const Icon = test.skill === "listening" ? Headphones : BookOpen;
  const bandTable =
    test.skill === "listening" ? LISTENING_BAND_TABLE : READING_BAND_TABLE;

  const primaryCta =
    summary.status === "in_progress"
      ? t.continueFull
      : summary.status === "completed"
        ? t.retakeFull
        : t.launchFull;

  return (
    <StaggerContainer className="space-y-6">
      {/* Test Selector Strip */}
      <StaggerItem>
        <div className="flex flex-col gap-3 rounded-2xl border border-[var(--lt-border-card)] bg-[var(--lt-surface)] p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-canvas)]">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
            <span className="font-semibold text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
              {activeSkill === "listening" ? "Listening" : "Reading"} ({skillTests.length} ta test)
            </span>
            <span className="font-semibold text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">
              {test.testNumber}
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            {skillTests.map((st) => {
              const stSummary = testSummary(state, st.id);
              const isSelected = st.id === test.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setCurrentId(st.id)}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                    isSelected
                      ? "bg-[var(--lt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] text-white shadow-xs shadow-black/10"
                      : "border border-[var(--lt-border-card)] bg-[var(--lt-well)]/70 text-[var(--lt-text-2)] hover:border-[#D4D0C8] hover:bg-[var(--lt-shell)]/40 hover:text-[var(--lt-text)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text-2)] dark:hover:border-[#44423C]"
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      stSummary.status === "completed"
                        ? isSelected
                          ? "bg-[var(--lt-surface)]"
                          : "bg-[var(--lt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)]"
                        : stSummary.status === "in_progress"
                          ? "bg-amber-400"
                          : isSelected
                            ? "bg-[var(--lt-surface)]/70"
                            : "bg-slate-300 dark:bg-slate-600"
                    )}
                  />
                  <span>{st.testNumber}</span>
                </button>
              );
            })}
          </div>
        </div>
      </StaggerItem>

      <PageHeader
        eyebrow={`${test.testNumber} · ${activeSkill === "listening" ? "Listening" : "Reading"}`}
        title={`${test.testNumber} — ${activeSkill === "listening" ? "Listening" : "Reading"}`}
        subtitle={`${test.questionsCount} ${tc.questions} · ${test.sectionsCount} ${test.skill === "listening" ? tc.parts : tc.passages} · ${test.durationMinutes} ${tc.minutes}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <TestShareBar
              testUrl={test.routePath}
              title={`${test.testNumber} — ${activeSkill === "listening" ? "Listening" : "Reading"}`}
              compact
            />
            <Link href={test.routePath} className={cn(btnPrimary, "relative z-20 cursor-pointer")}>
              {summary.status === "completed" ? (
                <RotateCcw className="pointer-events-none h-4 w-4" />
              ) : (
                <Play className="pointer-events-none h-4 w-4 fill-current" />
              )}
              <span className="pointer-events-none">{primaryCta}</span>
            </Link>
          </div>
        }
      />

      {/* Top Spec Strip */}
      <StaggerItem className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card hoverLift className="p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
            <Clock className="h-4 w-4 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]" />
            <span>{tc.minutes}</span>
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[var(--lt-text)] dark:text-[var(--dt-text)]">
            <AnimatedNumber value={test.durationMinutes} />
            {test.extraCheckMinutes ? ` + ${test.extraCheckMinutes}` : ""}
          </div>
        </Card>

        <Card hoverLift className="p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
            <Layers className="h-4 w-4 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]" />
            <span>{test.skill === "listening" ? tc.parts : tc.passages}</span>
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[var(--lt-text)] dark:text-[var(--dt-text)]">
            <AnimatedNumber value={test.sectionsCount} />
          </div>
        </Card>

        <Card hoverLift className="p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
            <Icon className="h-4 w-4 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]" />
            <span>{tc.questions}</span>
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[var(--lt-text)] dark:text-[var(--dt-text)]">
            <AnimatedNumber value={test.questionsCount} />
          </div>
        </Card>

        <Card hoverLift className="p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
            <Award className="h-4 w-4 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]" />
            <span>{tc.bestBand}</span>
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">
            {summary.bestBand !== null ? (
              <AnimatedNumber value={summary.bestBand} decimals={1} />
            ) : (
              "—"
            )}
          </div>
        </Card>
      </StaggerItem>

      {/* Main 3-Column Grid */}
      <StaggerItem className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card className="overflow-hidden">
            <div className="border-b border-slate-100 px-6 py-4 dark:border-[var(--dt-border-canvas)]">
              <h2 className="text-base font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                {t.overview}
              </h2>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-white/[0.06]">
              {test.sections.map((sec, idx) => {
                const label =
                  lang === "uz"
                    ? sec.labelUz
                    : lang === "ru"
                      ? sec.labelRu
                      : sec.labelEn;
                const qTypes =
                  lang === "uz"
                    ? sec.questionTypesUz
                    : lang === "ru"
                      ? sec.questionTypesRu
                      : sec.questionTypesEn;

                const latestSecScore = summary.latest?.partScores?.[idx];
                const latestSecTotal =
                  summary.latest?.partTotals?.[idx] ?? sec.count;

                return (
                  <div key={sec.index} className="p-5 sm:px-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Badge tone="blue">{label}</Badge>
                        <h3 className="text-sm font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                          {sec.title}
                        </h3>
                      </div>
                      <Badge tone="neutral" mono>
                        {sec.range} ({sec.count})
                      </Badge>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                      {qTypes}
                    </p>

                    {latestSecScore !== undefined && (
                      <div className="mt-3">
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                          <span className="text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                            {tc.lastScore}
                          </span>
                          <span className="font-semibold tabular-nums text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">
                            {latestSecScore} / {latestSecTotal}
                          </span>
                        </div>
                        <ProgressBar
                          value={latestSecScore}
                          max={latestSecTotal}
                          className="h-1.5"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Attempt History */}
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-[var(--dt-border-canvas)]">
              <h2 className="text-base font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                {t.yourHistory}
              </h2>
              {summary.attempts.length > 0 && (
                <Link
                  href="/dashboard/results"
                  className="text-xs font-semibold text-[var(--lt-accent-text)] hover:text-[var(--lt-text)] dark:text-[var(--dt-accent-text)]"
                >
                  {DICT[lang].nav.results} &rarr;
                </Link>
              )}
            </div>

            {summary.attempts.length === 0 ? (
              <div className="p-6 text-sm text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                {t.noHistory}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                {summary.attempts.map((att) => {
                  const dt = new Date(att.submittedAt).toLocaleString(
                    lang === "ru" ? "ru-RU" : lang === "uz" ? "uz-UZ" : "en-GB",
                    {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    }
                  );
                  return (
                    <div
                      key={att.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-sm"
                    >
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="h-4 w-4 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]" />
                        <div>
                          <div className="text-xs font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                            {dt}
                          </div>
                          <div className="text-xs tabular-nums text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                            {t.timeTaken}: {formatDuration(att.timeSpentSec)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-xs font-medium tabular-nums text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
                          {att.rawScore} / 40
                        </span>
                        <Badge tone="blue" mono>
                          Band {att.band.toFixed(1)}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Official Band Conversion Table */}
        <div>
          <Card className="overflow-hidden">
            <div className="border-b border-slate-100 px-6 py-4 dark:border-[var(--dt-border-canvas)]">
              <h2 className="text-base font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                {t.bandTable}
              </h2>
            </div>

            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-[var(--lt-well)]/70 text-xs text-[var(--lt-muted)] dark:border-[var(--dt-border-canvas)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-muted)]">
                  <th className="px-6 py-3 font-medium">{t.rawScore}</th>
                  <th className="px-6 py-3 text-right font-medium">
                    {t.bandScore}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs tabular-nums dark:divide-white/[0.06]">
                {bandTable.map((row) => (
                  <tr
                    key={row.band}
                    className="transition-colors hover:bg-[var(--lt-well)] dark:hover:bg-[var(--dt-elevated)]"
                  >
                    <td className="px-6 py-2.5 text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
                      {row.raw} / 40
                    </td>
                    <td className="px-6 py-2.5 text-right font-bold text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">
                      {row.band}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="border-t border-slate-100 p-4 dark:border-[var(--dt-border-canvas)]">
              <Link
                href="/dashboard/practice"
                className={cn(btnOutline, "relative z-20 cursor-pointer w-full text-xs")}
              >
                <span className="pointer-events-none">{DICT[lang].nav.practice}</span>
              </Link>
            </div>
          </Card>
        </div>
      </StaggerItem>
    </StaggerContainer>
  );
}
