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
      {/* Top Paper Header */}
      <div className="border-b border-slate-100 px-5 pt-5 pb-4 dark:border-white/[0.06]">
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium",
              isListening
                ? "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400"
                : "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-400"
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{skillLabel}</span>
          </span>

          {summary.status === "completed" ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {t.completed}
            </span>
          ) : summary.status === "in_progress" ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              {t.inProgress}
            </span>
          ) : (
            <span className="text-xs text-slate-400 dark:text-slate-500">
              {t.notStarted}
            </span>
          )}
        </div>

        {/* Clean Single-Line Title */}
        <h3
          title={test.testNumber}
          className="mt-3 truncate text-base font-semibold tracking-tight text-slate-900 dark:text-slate-50"
        >
          {test.testNumber}
        </h3>

        {/* Clean Spec Strip */}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-200">
              {test.durationMinutes}
            </span>{" "}
            {t.minutes}
          </span>
          <span className="text-slate-300 dark:text-slate-700">·</span>
          <span className="inline-flex items-center gap-1">
            <Layers className="h-3.5 w-3.5 text-slate-400" />
            <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-200">
              {test.sectionsCount}
            </span>{" "}
            {isListening ? t.parts : t.passages}
          </span>
          <span className="text-slate-300 dark:text-slate-700">·</span>
          <span>
            <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-200">
              {test.questionsCount}
            </span>{" "}
            {t.questions}
          </span>
        </div>
      </div>

      {/* Metrics & Actions */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="mb-4 rounded-xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5 dark:border-white/[0.06] dark:bg-white/[0.03]">
          {summary.status === "in_progress" && summary.prog ? (
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">
                  {t.inProgress}
                </span>
                <span className="font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                  {summary.prog.answered} / {summary.prog.total}
                </span>
              </div>
              <ProgressBar value={summary.prog.answered} max={summary.prog.total} />
            </div>
          ) : summary.latest ? (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.bestBand}
                </div>
                <div className="mt-0.5 text-sm font-bold tabular-nums text-blue-600 dark:text-blue-400">
                  {summary.bestBand?.toFixed(1)}
                </div>
              </div>
              <div className="border-x border-slate-200/80 dark:border-white/[0.08]">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.lastScore}
                </div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {summary.latest.rawScore}/40
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.attempts}
                </div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {summary.attempts.length}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">
                {t.lastScore}
              </span>
              <span className="font-medium tabular-nums text-slate-500 dark:text-slate-400">
                — / 40
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href={test.routePath}
            prefetch={true}
            className={cn(btnPrimary, "relative z-20 flex-1 py-2.5 text-xs")}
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
            className={cn(btnOutline, "relative z-20 px-3.5 py-2.5 text-xs")}
          >
            <span className="pointer-events-none">{t.details}</span>
            <ArrowUpRight className="pointer-events-none h-3.5 w-3.5 text-slate-400" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
