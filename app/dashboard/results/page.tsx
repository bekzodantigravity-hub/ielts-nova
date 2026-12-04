"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BarChart3,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Flag,
  Headphones,
  Layers,
  Lightbulb,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import ResultsLoading from "./loading";
import {
  AnimatedNumber,
  SPRING_SNAPPY,
  SPRING_TACTILE,
  StaggerContainer,
  StaggerItem,
} from "@/components/motion";
import {
  Badge,
  btnPrimary,
  Card,
  EmptyState,
  PageHeader,
  ProgressBar,
  StatCard,
  TabBar,
} from "@/components/ui";
import { getQuestionExplanation } from "@/lib/explanations";
import { DICT } from "@/lib/i18n";
import { testSummary, useAppState } from "@/lib/store";
import { TEST_BY_ID } from "@/lib/tests-registry";
import { cn, formatDuration, roundBand } from "@/lib/utils";

type AnswerStatusFilter = "all" | "incorrect" | "correct" | "unanswered";

export default function ResultsAnalyticsPage() {
  return (
    <Suspense fallback={<ResultsLoading />}>
      <motion.div
        initial={{ opacity: 0, filter: "blur(5px)" }}
        animate={{ opacity: 1, filter: "blur(0px)" }}
        transition={{ duration: 0.15, ease: "easeOut" }}
      >
        <ResultsAnalyticsContent />
      </motion.div>
    </Suspense>
  );
}

function ResultsAnalyticsContent() {
  const state = useAppState();
  const lang = state.lang;
  const t = DICT[lang].results;

  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(
    state.attempts[0]?.id ?? null
  );
  const [statusFilter, setStatusFilter] = useState<AnswerStatusFilter>("all");
  const [expandedQ, setExpandedQ] = useState<number | null>(null);
  const [retryInputs, setRetryInputs] = useState<Record<number, string>>({});
  const [retryFeedback, setRetryFeedback] = useState<Record<number, boolean | null>>({});

  const handleVerifyRetry = (qNum: number, correctAns: string) => {
    const entered = (retryInputs[qNum] || "").trim().toLowerCase();
    const target = correctAns.trim().toLowerCase();
    const isOk =
      entered === target ||
      target.split("/").map((s) => s.trim()).includes(entered);
    setRetryFeedback((prev) => ({ ...prev, [qNum]: isOk }));
  };

  useEffect(() => {
    if (
      state.attempts.length > 0 &&
      (!selectedAttemptId ||
        !state.attempts.some((a) => a.id === selectedAttemptId))
    ) {
      setSelectedAttemptId(state.attempts[0].id);
    }
  }, [state.attempts, selectedAttemptId]);

  const listeningAttempts = state.attempts.filter((a) => a.skill === "listening");
  const readingAttempts = state.attempts.filter((a) => a.skill === "reading");
  const listeningBest =
    listeningAttempts.length > 0
      ? Math.max(...listeningAttempts.map((a) => a.band))
      : null;
  const readingBest =
    readingAttempts.length > 0
      ? Math.max(...readingAttempts.map((a) => a.band))
      : null;

  const avgBand =
    state.attempts.length > 0
      ? roundBand(
          state.attempts.reduce((s, a) => s + a.band, 0) / state.attempts.length
        )
      : null;

  const activeAttempt =
    state.attempts.find((a) => a.id === selectedAttemptId) ??
    state.attempts[0] ??
    null;

  if (!activeAttempt) {
    return (
      <div className="space-y-6">
        <PageHeader title={t.title} subtitle={t.subtitle} />
        <EmptyState
          icon={BarChart3}
          title={t.emptyTitle}
          description={t.emptyDesc}
          action={
            <Link href="/dashboard/practice" className={cn(btnPrimary, "relative z-20 cursor-pointer")}>
              <span className="pointer-events-none">{DICT[lang].nav.practice}</span>
            </Link>
          }
        />
      </div>
    );
  }

  const meta = TEST_BY_ID[activeAttempt.testId];
  const allQs = activeAttempt.questions;
  const correctCount = allQs.filter((q) => q.isCorrect).length;
  const unansweredCount = allQs.filter((q) => q.userAnswer.trim() === "").length;
  const incorrectCount = allQs.length - correctCount - unansweredCount;

  const filteredQuestions = allQs.filter((q) => {
    const empty = q.userAnswer.trim() === "";
    if (statusFilter === "correct") return q.isCorrect;
    if (statusFilter === "unanswered") return empty;
    if (statusFilter === "incorrect") return !q.isCorrect && !empty;
    return true;
  });

  return (
    <StaggerContainer className="space-y-6">
      <PageHeader title={t.title} subtitle={t.subtitle} />

      {/* Top 4 KPI Cards */}
      <StaggerItem className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          icon={Layers}
          label={t.totalAttempts}
          value={state.attempts.length}
        />
        <StatCard
          icon={Award}
          label={t.avgBand}
          value={
            avgBand !== null ? <AnimatedNumber value={avgBand} decimals={1} /> : "—"
          }
          accent
        />
        <StatCard
          icon={Headphones}
          label={t.bestListening}
          value={
            listeningBest !== null ? (
              <AnimatedNumber value={listeningBest} decimals={1} />
            ) : (
              "—"
            )
          }
        />
        <StatCard
          icon={BookOpen}
          label={t.bestReading}
          value={
            readingBest !== null ? (
              <AnimatedNumber value={readingBest} decimals={1} />
            ) : (
              "—"
            )
          }
        />
      </StaggerItem>

      {/* Attempt Selector + Section Breakdown */}
      <StaggerItem>
        <Card className="p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <label
                htmlFor="attemptSelect"
                className="text-xs font-semibold uppercase tracking-wider text-[var(--lt-muted)] dark:text-[var(--dt-muted)]"
              >
                {t.selectAttempt}
              </label>
              <select
                id="attemptSelect"
                value={activeAttempt.id}
                onChange={(e) => setSelectedAttemptId(e.target.value)}
                className="rounded-lg border border-[var(--lt-border-card)] bg-[var(--lt-surface)] px-3 py-2 text-xs font-semibold text-[var(--lt-text)] outline-none focus:border-[var(--lt-accent)] dark:focus:border-[var(--dt-accent)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text)]"
              >
                {state.attempts.map((att) => {
                  const m = TEST_BY_ID[att.testId];
                  const d = new Date(att.submittedAt).toLocaleString(
                    lang === "ru" ? "ru-RU" : lang === "uz" ? "uz-UZ" : "en-GB",
                    {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    }
                  );
                  return (
                    <option key={att.id} value={att.id}>
                      {m?.titleEn ?? att.testId} — Band {att.band.toFixed(1)} (
                      {att.rawScore}/40) · {d}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="flex items-center gap-2.5">
              <Badge tone="dark" mono>
                {activeAttempt.rawScore} / {activeAttempt.total}
              </Badge>
              <Badge tone="emerald" mono className="px-2.5 py-1 text-xs">
                Band {activeAttempt.band.toFixed(1)}
              </Badge>
              <span className="tabular-nums text-xs text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                {formatDuration(activeAttempt.timeSpentSec)}
              </span>
            </div>
          </div>

          {/* Per-Section Accuracy */}
          {meta && (
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {meta.sections.map((sec, idx) => {
                const sc = activeAttempt.partScores[idx] ?? 0;
                const tot = activeAttempt.partTotals[idx] ?? sec.count;
                const secLabel =
                  lang === "uz"
                    ? sec.labelUz
                    : lang === "ru"
                      ? sec.labelRu
                      : sec.labelEn;
                return (
                  <div
                    key={sec.index}
                    className="rounded-xl border border-[var(--lt-border-card)] bg-[var(--lt-well)] p-3.5 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)]"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-zinc-800 dark:text-[var(--dt-text-2)]">
                        {secLabel}
                      </span>
                      <span className="tabular-nums font-bold text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">
                        {sc} / {tot}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                      {sec.title}
                    </div>
                    <ProgressBar value={sc} max={tot} className="mt-2 h-1.5" />
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </StaggerItem>

      {/* Filter Bar + 40-Question Diagnostic Table */}
      <StaggerItem className="space-y-4">
        <TabBar<AnswerStatusFilter>
          active={statusFilter}
          onChange={setStatusFilter}
          tabs={[
            { id: "all", label: t.all, count: allQs.length },
            { id: "incorrect", label: t.incorrect, count: incorrectCount },
            { id: "correct", label: t.correct, count: correctCount },
            { id: "unanswered", label: t.unanswered, count: unansweredCount },
          ]}
        />

        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeAttempt.id}-${statusFilter}`}
            initial={{ opacity: 0, filter: "blur(4px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(4px)" }}
            transition={{ duration: 0.15, ease: "easeOut" }}
          >
            <Card className="overflow-hidden">
              <div className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                {filteredQuestions.map((item) => {
                  const empty = item.userAnswer.trim() === "";
                  const isExpanded = expandedQ === item.q;
                  const exp = getQuestionExplanation(
                    activeAttempt.testId,
                    item.q,
                    item.correctAnswer,
                    lang
                  );

                  return (
                    <div key={item.q} className="transition-colors">
                      <div className="flex flex-col gap-2 px-5 py-3.5 hover:bg-[var(--lt-well)] sm:flex-row sm:items-center sm:justify-between dark:hover:bg-zinc-900/40">
                        <div className="flex items-center gap-3">
                          <span
                            className={cn(
                              "flex h-8 w-10 shrink-0 items-center justify-center rounded-md border tabular-nums text-xs font-bold",
                              item.isCorrect
                                ? "border-[var(--lt-border-card)] bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)] text-[var(--lt-text)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-text)]"
                                : "border-red-500/30 bg-red-500/10 text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-400"
                            )}
                          >
                            Q{item.q}
                          </span>

                          <div>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                              <span className="text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                                {t.yourAnswer}:{" "}
                                <strong
                                  className={cn(
                                    "tabular-nums",
                                    empty
                                      ? "italic text-slate-400 dark:text-[var(--dt-muted)]"
                                      : item.isCorrect
                                        ? "text-[var(--lt-text)] dark:text-[var(--dt-text)]"
                                        : "text-red-600 dark:text-red-400"
                                  )}
                                >
                                  {empty ? t.noAnswer : item.userAnswer}
                                </strong>
                              </span>

                              {!item.isCorrect && (
                                <span className="text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                                  {t.correctAnswer}:{" "}
                                  <strong className="tabular-nums text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                                    {item.correctAnswer}
                                  </strong>
                                </span>
                              )}

                              {item.flagged && (
                                <span className="inline-flex items-center gap-1 tabular-nums text-[10px] text-sky-600 dark:text-sky-400">
                                  <Flag className="h-3 w-3" />
                                  Flagged
                                </span>
                              )}
                            </div>

                            {item.note && (
                              <p className="mt-1 text-xs text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                                <span className="font-semibold text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">
                                  {t.noteLabel}
                                </span>{" "}
                                {item.note}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedQ(isExpanded ? null : item.q)
                            }
                            className={cn(
                              "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer",
                              isExpanded
                                ? "bg-[var(--lt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] text-white shadow-xs"
                                : "border border-[var(--lt-border-card)] bg-[var(--lt-well)] text-[var(--lt-text)] hover:bg-[var(--lt-canvas)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-text-2)]"
                            )}
                          >
                            <Lightbulb className="h-3.5 w-3.5" />
                            <span>
                              {isExpanded
                                ? lang === "uz"
                                  ? "Yopish"
                                  : lang === "ru"
                                    ? "Скрыть"
                                    : "Collapse"
                                : lang === "uz"
                                  ? "Tushuntirish"
                                  : lang === "ru"
                                    ? "Объяснение"
                                    : "Explanation"}
                            </span>
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>

                          {item.isCorrect ? (
                            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)] text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">
                              <Check className="h-4 w-4" />
                            </span>
                          ) : (
                            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-red-500/15 text-red-600 dark:text-red-400">
                              <X className="h-4 w-4" />
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Expandable Explanation Panel */}
                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.22 }}
                            className="overflow-hidden border-t border-[var(--lt-border-card)]/70 bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)] p-4 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-well)] sm:p-5"
                          >
                            <div className="space-y-3">
                              {/* Evidence Quote */}
                              <div className="rounded-xl border border-[var(--lt-border-card)] bg-[var(--lt-surface)]/80 p-3 text-xs dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)]">
                                <div className="flex items-center gap-1.5 font-bold text-[var(--lt-text)] dark:text-[var(--dt-text-2)]">
                                  <Sparkles className="h-3.5 w-3.5 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]" />
                                  <span>
                                    {lang === "uz"
                                      ? "Matndan / Audio transkriptdan dalil:"
                                      : lang === "ru"
                                        ? "Цитата из текста / аудио:"
                                        : "Contextual Evidence Quote:"}
                                  </span>
                                </div>
                                <p className="mt-1 font-serif italic text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
                                  {exp.evidence}
                                </p>
                              </div>

                              {/* Why this answer is correct */}
                              <div className="rounded-xl border border-[var(--lt-border-card)] bg-[var(--lt-surface)]/70 p-3 text-xs dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)]">
                                <div className="font-bold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                                  💡{" "}
                                  {lang === "uz"
                                    ? "Nima uchun bu javob to'g'ri?"
                                    : lang === "ru"
                                      ? "Почему этот ответ правильный?"
                                      : "Why is this answer correct?"}
                                </div>
                                <p className="mt-1 leading-relaxed text-[var(--lt-text-2)] dark:text-[var(--dt-muted)]">
                                  {lang === "uz"
                                    ? exp.whyCorrectUz
                                    : lang === "ru"
                                      ? exp.whyCorrectRu
                                      : exp.whyCorrectEn}
                                </p>
                              </div>

                              {/* Trap / Distractor explanation */}
                              <div className="rounded-xl border border-sky-500/25 bg-sky-50/60 p-3 text-xs dark:border-sky-500/25 dark:bg-sky-950/30">
                                <div className="font-bold text-sky-950 dark:text-sky-300">
                                  ✦{" "}
                                  {lang === "uz"
                                    ? "Qayerda adashish mumkin edi? (Chalg'ituvchi omillar)"
                                    : lang === "ru"
                                      ? "Где можно было ошибиться? (Дистракторы)"
                                      : "Common Trap & Distractor Breakdown"}
                                </div>
                                <p className="mt-1 leading-relaxed text-sky-900/90 dark:text-sky-200/90">
                                  {lang === "uz"
                                    ? exp.mistakeTrapUz
                                    : lang === "ru"
                                      ? exp.mistakeTrapRu
                                      : exp.mistakeTrapEn}
                                </p>
                              </div>

                              {/* Strategy Tip */}
                              <div className="rounded-xl border border-[var(--lt-border-card)] bg-[var(--lt-well)] p-3 text-xs dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)]">
                                <div className="font-bold text-[var(--lt-text)] dark:text-[var(--dt-text-2)]">
                                  🎯{" "}
                                  {lang === "uz"
                                    ? "IELTS imtihon ko'nikmasi:"
                                    : lang === "ru"
                                      ? "Стратегический совет IELTS:"
                                      : "Exam Strategy Tip:"}
                                </div>
                                <p className="mt-1 text-[var(--lt-text-2)] dark:text-[var(--dt-muted)]">
                                  {lang === "uz"
                                    ? exp.skillTipUz
                                    : lang === "ru"
                                      ? exp.skillTipRu
                                      : exp.skillTipEn}
                                </p>
                              </div>

                              {/* Interactive Re-attempt Box */}
                              <div className="rounded-xl border border-[var(--lt-border-card)] bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)] p-3.5 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-well)]">
                                <div className="flex items-center gap-2 text-xs font-bold text-[var(--lt-text)] dark:text-[var(--dt-text-2)]">
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  <span>
                                    {lang === "uz"
                                      ? "Qayta urinish: Savolni mustahkamlang"
                                      : lang === "ru"
                                        ? "Повторная попытка: Закрепите навык"
                                        : "Interactive Retry: Reinforce Learning"}
                                  </span>
                                </div>
                                <p className="mt-0.5 text-[11px] text-[var(--lt-text)] dark:text-[var(--dt-text-2)]">
                                  {lang === "uz"
                                    ? "Tushuntirishni o'qib, to'g'ri javobni yozing va o'zingizni tekshiring:"
                                    : lang === "ru"
                                      ? "Прочитав объяснение, введите правильный ответ и проверьте себя:"
                                      : "After reading the explanation, type your revised answer and verify:"}
                                </p>

                                <div className="mt-2.5 flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={retryInputs[item.q] || ""}
                                    onChange={(e) =>
                                      setRetryInputs((prev) => ({
                                        ...prev,
                                        [item.q]: e.target.value,
                                      }))
                                    }
                                    placeholder={
                                      lang === "uz"
                                        ? "To'g'ri javobni kiriting..."
                                        : lang === "ru"
                                          ? "Введите правильный ответ..."
                                          : "Type your answer..."
                                    }
                                    className="flex-1 rounded-lg border border-zinc-300 bg-[var(--lt-surface)] px-3 py-1.5 text-xs font-bold text-[var(--lt-text)] focus:border-[var(--lt-accent)] dark:focus:border-[var(--dt-accent)] focus:outline-none dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text)]"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleVerifyRetry(
                                        item.q,
                                        item.correctAnswer
                                      )
                                    }
                                    className="btn-sheen shrink-0 rounded-lg bg-[var(--lt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[var(--lt-accent-hover)] dark:hover:bg-[var(--dt-accent-hover)] cursor-pointer"
                                  >
                                    {lang === "uz"
                                      ? "Tekshirish"
                                      : lang === "ru"
                                        ? "Проверить"
                                        : "Check"}
                                  </button>
                                </div>

                                {retryFeedback[item.q] !== undefined &&
                                  retryFeedback[item.q] !== null && (
                                    <motion.div
                                      initial={{ opacity: 0 }}
                                      animate={{ opacity: 1 }}
                                      transition={{ duration: 0.15 }}
                                      className={cn(
                                        "mt-2 flex items-center gap-1.5 rounded-lg p-2 text-xs font-bold",
                                        retryFeedback[item.q]
                                          ? "bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)] text-[var(--lt-text)] dark:text-[var(--dt-text-2)]"
                                          : "bg-red-500/20 text-red-900 dark:text-red-200"
                                      )}
                                    >
                                      {retryFeedback[item.q] ? (
                                        <>
                                          <Check className="h-4 w-4 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]" />
                                          <span>
                                            {lang === "uz"
                                              ? "Barakalla! Endi to'g'ri topdingiz. Tushuntirishni to'liq o'zlashtirdingiz!"
                                              : lang === "ru"
                                                ? "Отлично! Теперь ответ верный. Вы поняли ошибку!"
                                                : "Excellent! You got it right and understood the logic!"}
                                          </span>
                                        </>
                                      ) : (
                                        <>
                                          <X className="h-4 w-4 text-red-600 dark:text-red-400" />
                                          <span>
                                            {lang === "uz"
                                              ? "Hali ham noaniq. Yuqoridagi tushuntirish va dalilni yana bir bor diqqat bilan o'qing."
                                              : lang === "ru"
                                                ? "Пока неверно. Внимательно перечитайте цитату и объяснение выше."
                                                : "Not quite yet. Please review the context quote and explanation above."}
                                          </span>
                                        </>
                                      )}
                                    </motion.div>
                                  )}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </Card>
          </motion.div>
        </AnimatePresence>
      </StaggerItem>
    </StaggerContainer>
  );
}
