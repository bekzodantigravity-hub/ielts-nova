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
import { btnOutline, btnSoft, Card, ProgressBar } from "./ui";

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
      <div className="border-b border-[#E7E5DF] px-5 pt-4 pb-4 dark:border-[#2E2D2A]">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#615E57] dark:text-[#A8A49B]">
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                isListening
                  ? "bg-[#B91C1C] dark:bg-[#E05263]"
                  : "bg-[#5C5952] dark:bg-[#9E9A90]"
              )}
            />
            <Icon className="h-3 w-3 opacity-75" />
            <span>{skillLabel}</span>
          </span>

          {summary.status === "completed" ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#181715] dark:text-[#F5F4F0]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#B91C1C] dark:text-[#E05263]" />
              {t.completed}
            </span>
          ) : summary.status === "in_progress" ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#B45309] dark:text-[#E5A93C]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#B45309] dark:bg-[#E5A93C]" />
              {t.inProgress}
            </span>
          ) : (
            <span className="text-[11px] text-[#949087] dark:text-[#78746C]">
              {t.notStarted}
            </span>
          )}
        </div>

        <h3
          title={test.testNumber}
          className="mt-2.5 truncate text-[15px] font-semibold tracking-tight text-[#181715] dark:text-[#F5F4F0]"
        >
          {test.testNumber}
        </h3>

        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#7D7970] dark:text-[#9E9A90]">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 opacity-70" />
            <span className="font-medium tabular-nums text-[#47443E] dark:text-[#D1CDC4]">
              {test.durationMinutes}
            </span>{" "}
            {t.minutes}
          </span>
          <span className="text-[#D4D0C8] dark:text-[#44423C]">·</span>
          <span className="inline-flex items-center gap-1">
            <Layers className="h-3.5 w-3.5 opacity-70" />
            <span className="font-medium tabular-nums text-[#47443E] dark:text-[#D1CDC4]">
              {test.sectionsCount}
            </span>{" "}
            {isListening ? t.parts : t.passages}
          </span>
          <span className="text-[#D4D0C8] dark:text-[#44423C]">·</span>
          <span>
            <span className="font-medium tabular-nums text-[#47443E] dark:text-[#D1CDC4]">
              {test.questionsCount}
            </span>{" "}
            {t.questions}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div className="mb-4 rounded-lg border border-[#E7E5DF] bg-white px-3.5 py-2.5 dark:border-[#32312D] dark:bg-[#1C1C1A]">
          {summary.status === "in_progress" && summary.prog ? (
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="text-[#7D7970] dark:text-[#9E9A90]">
                  {t.inProgress}
                </span>
                <span className="font-semibold tabular-nums text-[#181715] dark:text-[#F5F4F0]">
                  {summary.prog.answered} / {summary.prog.total}
                </span>
              </div>
              <ProgressBar value={summary.prog.answered} max={summary.prog.total} />
            </div>
          ) : summary.latest ? (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-[11px] text-[#8C887F] dark:text-[#78746C]">
                  {t.bestBand}
                </div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums text-[#B91C1C] dark:text-[#E05263]">
                  {summary.bestBand?.toFixed(1)}
                </div>
              </div>
              <div className="border-x border-[#E7E5DF] dark:border-[#32312D]">
                <div className="text-[11px] text-[#8C887F] dark:text-[#78746C]">
                  {t.lastScore}
                </div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums text-[#181715] dark:text-[#F5F4F0]">
                  {summary.latest.rawScore}/40
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#8C887F] dark:text-[#78746C]">
                  {t.attempts}
                </div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums text-[#181715] dark:text-[#F5F4F0]">
                  {summary.attempts.length}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#8C887F] dark:text-[#78746C]">
                {t.lastScore}
              </span>
              <span className="font-medium tabular-nums text-[#7D7970] dark:text-[#9E9A90]">
                — / 40
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={test.routePath}
            prefetch={true}
            className={cn(btnSoft, "relative z-20 flex-1 py-2 text-xs")}
          >
            {summary.status === "completed" ? (
              <RotateCcw className="pointer-events-none h-3.5 w-3.5 opacity-75" />
            ) : (
              <Play className="pointer-events-none h-3 w-3 fill-current opacity-80" />
            )}
            <span className="pointer-events-none">{ctaLabel}</span>
          </Link>
          <Link
            href={moduleHref}
            prefetch={true}
            className={cn(btnOutline, "relative z-20 px-3 py-2 text-xs")}
          >
            <span className="pointer-events-none">{t.details}</span>
            <ArrowUpRight className="pointer-events-none h-3.5 w-3.5 opacity-60" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
