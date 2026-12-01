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
  const skillLabel = test.skill === "listening" ? "LISTENING" : "READING";

  const moduleHref =
    test.skill === "listening" ? "/dashboard/listening" : "/dashboard/reading";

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
      {/* Top Paper Header */}
      <div className="border-b border-zinc-200/70 px-5 pt-4 pb-4 dark:border-zinc-800/80">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-zinc-500 dark:text-zinc-400">
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                test.skill === "listening"
                  ? "bg-[#C8102E]"
                  : "bg-zinc-900 dark:bg-zinc-200"
              )}
            />
            <Icon className="h-3 w-3 text-zinc-400 dark:text-zinc-500" />
            <span>{skillLabel}</span>
          </span>

          {summary.status === "completed" ? (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-zinc-900 dark:text-zinc-100">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#C8102E]" />
              {t.completed}
            </span>
          ) : summary.status === "in_progress" ? (
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[#C8102E]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C8102E]" />
              {t.inProgress}
            </span>
          ) : (
            <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
              {t.notStarted}
            </span>
          )}
        </div>

        {/* Clean Single-Line Title (never wraps awkwardly in a cramped pill) */}
        <h3
          title={test.testNumber}
          className="mt-2.5 truncate text-[16px] font-semibold tracking-[-0.02em] text-zinc-950 dark:text-zinc-50"
        >
          {test.testNumber}
        </h3>

        {/* Architectural Spec Strip */}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
            <span className="font-mono font-medium tabular-nums text-zinc-800 dark:text-zinc-200">
              {test.durationMinutes}
            </span>{" "}
            {t.minutes}
          </span>
          <span className="text-zinc-300 dark:text-zinc-700">·</span>
          <span className="inline-flex items-center gap-1">
            <Layers className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />
            <span className="font-mono font-medium tabular-nums text-zinc-800 dark:text-zinc-200">
              {test.sectionsCount}
            </span>{" "}
            {test.skill === "listening" ? t.parts : t.passages}
          </span>
          <span className="text-zinc-300 dark:text-zinc-700">·</span>
          <span>
            <span className="font-mono font-medium tabular-nums text-zinc-800 dark:text-zinc-200">
              {test.questionsCount}
            </span>{" "}
            {t.questions}
          </span>
        </div>
      </div>

      {/* Metrics & Actions */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="mb-4 rounded-lg border border-zinc-200/70 bg-zinc-50/70 px-3.5 py-2.5 dark:border-zinc-800/80 dark:bg-zinc-900/50">
          {summary.status === "in_progress" && summary.prog ? (
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="text-zinc-500 dark:text-zinc-400">
                  {t.inProgress}
                </span>
                <span className="font-mono font-semibold tabular-nums text-zinc-950 dark:text-zinc-100">
                  {summary.prog.answered} / {summary.prog.total}
                </span>
              </div>
              <ProgressBar value={summary.prog.answered} max={summary.prog.total} />
            </div>
          ) : summary.latest ? (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {t.bestBand}
                </div>
                <div className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#C8102E]">
                  {summary.bestBand?.toFixed(1)}
                </div>
              </div>
              <div className="border-x border-zinc-200 dark:border-zinc-800">
                <div className="text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {t.lastScore}
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-zinc-950 dark:text-zinc-100">
                  {summary.latest.rawScore}/40
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {t.attempts}
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-zinc-950 dark:text-zinc-100">
                  {summary.attempts.length}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-500 dark:text-zinc-400">{t.lastScore}</span>
              <span className="font-mono text-[11px] font-medium tabular-nums text-zinc-600 dark:text-zinc-400">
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
              <Play className="pointer-events-none h-3.5 w-3.5 fill-current" />
            )}
            <span className="pointer-events-none">{ctaLabel}</span>
          </Link>
          <Link
            href={moduleHref}
            prefetch={true}
            className={cn(btnOutline, "relative z-20 px-3 py-2 text-xs")}
          >
            <span className="pointer-events-none">{t.details}</span>
            <ArrowUpRight className="pointer-events-none h-3.5 w-3.5 text-zinc-400" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
