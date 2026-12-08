"use client";

import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Headphones,
  Layers,
  Play,
  RotateCcw,
} from "lucide-react";
import Link from "next/link";
import { DICT, type Lang } from "@/lib/i18n";
import { type AppState, testSummary } from "@/lib/store";
import type { OfficialTest } from "@/lib/tests-registry";
import { cn } from "@/lib/utils";
import { TestShareBar } from "./test-share-bar";
import { btnOutline, btnPrimary, Card, ProgressBar } from "./ui";

export function TestCard({
  test,
  state,
}: {
  test: OfficialTest;
  state: AppState;
}) {
  const lang: Lang = state.lang;
  const t = DICT[lang].testCard;
  const summary = testSummary(state, test.id);
  const Icon = test.skill === "listening" ? Headphones : BookOpen;
  const isListening = test.skill === "listening";
  const skillLabel = isListening ? "Listening" : "Reading";

  const moduleHref = isListening
    ? "/dashboard/listening"
    : "/dashboard/reading";

  const ctaLabel =
    summary.status === "in_progress"
      ? t.continueTest
      : summary.status === "completed"
        ? t.retakeTest
        : t.startTest;

  return (
    <Card
      hoverLift
      className="group flex h-full flex-col justify-between overflow-hidden"
    >
      <div className="border-b border-[var(--lt-border-card)]/75 px-5 pt-4 pb-4 dark:border-[var(--dt-border-card)]">
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium",
              isListening
                ? "bg-[var(--lt-accent-tint)] text-[var(--lt-accent-soft-text)] dark:bg-[var(--dt-accent-tint)] dark:text-[var(--dt-accent-soft-text)]"
                : "bg-[var(--lt-canvas)] text-[var(--lt-text-2)] dark:bg-[var(--dt-elevated)] dark:text-[var(--dt-text-2)]"
            )}
          >
            <Icon className="h-3 w-3" />
            <span>{skillLabel}</span>
          </span>

          {summary.status === "completed" ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {t.completed}
            </span>
          ) : summary.status === "in_progress" ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--lt-accent-text)] dark:text-amber-400">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--lt-accent)] dark:bg-amber-400" />
              {t.inProgress}
            </span>
          ) : (
            <span className="text-[11px] text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
              {t.notStarted}
            </span>
          )}
        </div>

        <h3
          title={test.testNumber}
          className="mt-2.5 truncate text-[15px] font-semibold tracking-tight text-[var(--lt-text)] dark:text-[var(--dt-text)]"
        >
          {test.testNumber}
        </h3>

        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-[var(--lt-muted)] dark:text-[var(--dt-muted)]" />
            <span className="font-medium tabular-nums text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
              {test.durationMinutes}
            </span>{" "}
            {t.minutes}
          </span>
          <span className="text-[var(--lt-border-well)] dark:text-[var(--dt-border-well)]">·</span>
          <span className="inline-flex items-center gap-1">
            <Layers className="h-3.5 w-3.5 text-[var(--lt-muted)] dark:text-[var(--dt-muted)]" />
            <span className="font-medium tabular-nums text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
              {test.sectionsCount}
            </span>{" "}
            {isListening ? t.parts : t.passages}
          </span>
          <span className="text-[var(--lt-border-well)] dark:text-[var(--dt-border-well)]">·</span>
          <span>
            <span className="font-medium tabular-nums text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
              {test.questionsCount}
            </span>{" "}
            {t.questions}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div className="mb-4 rounded-lg border border-[var(--lt-border-well)] bg-[var(--lt-well)] px-3.5 py-2.5 dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)]">
          {summary.status === "in_progress" && summary.prog ? (
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                  {t.inProgress}
                </span>
                <span className="font-semibold tabular-nums text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">
                  {summary.prog.answered} / {summary.prog.total}
                </span>
              </div>
              <ProgressBar value={summary.prog.answered} max={summary.prog.total} />
            </div>
          ) : summary.latest ? (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-[11px] text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                  {t.bestBand}
                </div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">
                  {summary.bestBand?.toFixed(1)}
                </div>
              </div>
              <div className="border-x border-[var(--lt-border-well)] dark:border-[var(--dt-border-well)]">
                <div className="text-[11px] text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                  {t.lastScore}
                </div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                  {summary.latest.rawScore}/40
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                  {t.attempts}
                </div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                  {summary.attempts.length}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                {t.lastScore}
              </span>
              <span className="font-medium tabular-nums text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
                — / 40
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={test.routePath}
            prefetch={true}
            className={cn(btnPrimary, "relative z-20 flex-1 py-2 text-xs")}
          >
            {summary.status === "completed" ? (
              <RotateCcw className="pointer-events-none h-3.5 w-3.5" />
            ) : (
              <Play className="pointer-events-none h-3 w-3 fill-current" />
            )}
            <span className="pointer-events-none">{ctaLabel}</span>
          </Link>
          <Link
            href={moduleHref}
            prefetch={true}
            className={cn(btnOutline, "relative z-20 px-3 py-2 text-xs")}
          >
            <span className="pointer-events-none">{t.details}</span>
            <ArrowUpRight className="pointer-events-none h-3.5 w-3.5 text-[var(--lt-muted)] dark:text-[var(--dt-muted)]" />
          </Link>
          <TestShareBar
            testUrl={test.routePath}
            title={`${test.testNumber} · ${skillLabel}`}
            iconOnly
            className="relative z-20 shrink-0"
          />
        </div>
      </div>
    </Card>
  );
}
