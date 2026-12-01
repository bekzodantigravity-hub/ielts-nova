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
      <div className="border-b border-[#DCD2BC]/75 px-5 pt-4 pb-4 dark:border-[#243B5A]">
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium",
              isListening
                ? "bg-[#B45309]/12 text-[#92400E] dark:bg-[#3B82F6]/15 dark:text-[#93C5FD]"
                : "bg-[#EFE8D8] text-[#4A4235] dark:bg-[#1A2E4C] dark:text-[#CBD5E1]"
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
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#B45309] dark:text-amber-400">
              <span className="h-1.5 w-1.5 rounded-full bg-[#B45309] dark:bg-amber-400" />
              {t.inProgress}
            </span>
          ) : (
            <span className="text-[11px] text-[#786D5B] dark:text-[#8BA0BD]">
              {t.notStarted}
            </span>
          )}
        </div>

        <h3
          title={test.testNumber}
          className="mt-2.5 truncate text-[15px] font-semibold tracking-tight text-[#1E1A14] dark:text-[#F8FAFC]"
        >
          {test.testNumber}
        </h3>

        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#786D5B] dark:text-[#8BA0BD]">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-[#786D5B] dark:text-[#8BA0BD]" />
            <span className="font-medium tabular-nums text-[#4A4235] dark:text-[#CBD5E1]">
              {test.durationMinutes}
            </span>{" "}
            {t.minutes}
          </span>
          <span className="text-[#CFC3A9] dark:text-[#2A4263]">·</span>
          <span className="inline-flex items-center gap-1">
            <Layers className="h-3.5 w-3.5 text-[#786D5B] dark:text-[#8BA0BD]" />
            <span className="font-medium tabular-nums text-[#4A4235] dark:text-[#CBD5E1]">
              {test.sectionsCount}
            </span>{" "}
            {isListening ? t.parts : t.passages}
          </span>
          <span className="text-[#CFC3A9] dark:text-[#2A4263]">·</span>
          <span>
            <span className="font-medium tabular-nums text-[#4A4235] dark:text-[#CBD5E1]">
              {test.questionsCount}
            </span>{" "}
            {t.questions}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div className="mb-4 rounded-lg border border-[#CFC3A9] bg-[#F3EDE0] px-3.5 py-2.5 dark:border-[#2A4263] dark:bg-[#091322]">
          {summary.status === "in_progress" && summary.prog ? (
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="text-[#786D5B] dark:text-[#8BA0BD]">
                  {t.inProgress}
                </span>
                <span className="font-semibold tabular-nums text-[#B45309] dark:text-[#60A5FA]">
                  {summary.prog.answered} / {summary.prog.total}
                </span>
              </div>
              <ProgressBar value={summary.prog.answered} max={summary.prog.total} />
            </div>
          ) : summary.latest ? (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-[11px] text-[#786D5B] dark:text-[#8BA0BD]">
                  {t.bestBand}
                </div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums text-[#B45309] dark:text-[#60A5FA]">
                  {summary.bestBand?.toFixed(1)}
                </div>
              </div>
              <div className="border-x border-[#CFC3A9] dark:border-[#2A4263]">
                <div className="text-[11px] text-[#786D5B] dark:text-[#8BA0BD]">
                  {t.lastScore}
                </div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums text-[#1E1A14] dark:text-[#F8FAFC]">
                  {summary.latest.rawScore}/40
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#786D5B] dark:text-[#8BA0BD]">
                  {t.attempts}
                </div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums text-[#1E1A14] dark:text-[#F8FAFC]">
                  {summary.attempts.length}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#786D5B] dark:text-[#8BA0BD]">
                {t.lastScore}
              </span>
              <span className="font-medium tabular-nums text-[#4A4235] dark:text-[#CBD5E1]">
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
            <ArrowUpRight className="pointer-events-none h-3.5 w-3.5 text-[#786D5B] dark:text-[#8BA0BD]" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
