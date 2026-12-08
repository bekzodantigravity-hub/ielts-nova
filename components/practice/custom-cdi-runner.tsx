"use client";

import {
  ArrowLeft,
  Check,
  Clock,
  Moon,
  RotateCcw,
  Sun,
  Trophy,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BandRevealModal } from "@/components/exam/exam-orbit-overlays";
import { ListeningStage } from "@/components/exam/listening-stage";
import type { ExamTheme } from "@/components/exam/question-highlight-area";
import type { PassageHighlight } from "@/components/exam/reading-highlight-pane";
import { ReadingStage } from "@/components/exam/reading-stage";
import { TestShareBar } from "@/components/test-share-bar";
import { gradeExamSection } from "@/lib/exam-grading";
import type {
  CustomPracticeTest,
  SectionGradeReport,
} from "@/lib/exam-types";
import { getArchivedPracticeTests } from "@/lib/practice-local-store";
import { actions, useAppState } from "@/lib/store";
import type { TestId } from "@/lib/tests-registry";

interface CustomCdiPracticeRunnerProps {
  testId: string;
  candidateName: string;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function CustomCdiPracticeRunner({
  testId,
  candidateName,
}: CustomCdiPracticeRunnerProps) {
  const router = useRouter();
  const appState = useAppState();
  const [test, setTest] = useState<CustomPracticeTest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<ExamTheme>(() =>
    appState.theme === "dark" ? "dark" : "light"
  );

  // Candidate progress
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [highlights, setHighlights] = useState<PassageHighlight[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(60 * 60);
  const [transferSecondsLeft, setTransferSecondsLeft] = useState<number | null>(
    null
  );
  const [audioPartIndex, setAudioPartIndex] = useState(0);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioStarted, setAudioStarted] = useState(false);

  const [report, setReport] = useState<SectionGradeReport | null>(null);
  const [showBandReveal, setShowBandReveal] = useState(false);
  const startedAtRef = useRef(Date.now());

  useEffect(() => {
    let active = true;
    const cached = getArchivedPracticeTests().find((t) => t.id === testId);
    if (cached) {
      setTest(cached);
      setSecondsLeft((cached.durationMinutes || 60) * 60);
      setLoading(false);
    }

    fetch(`/api/practice-tests/${encodeURIComponent(testId)}`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((data: { ok?: boolean; test?: CustomPracticeTest; error?: string }) => {
        if (!active) return;
        if (data.ok && data.test) {
          setTest(data.test);
          setSecondsLeft((data.test.durationMinutes || 60) * 60);
          setError(null);
        } else if (!cached) {
          setError(data.error || "Test topilmadi.");
        }
      })
      .catch(() => {
        if (!active && !cached) setError("Testni yuklashda xatolik.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [testId]);

  const handleFinish = useCallback(() => {
    if (!test || report) return;
    const graded = gradeExamSection(test.skill, test.answerKey, answers);
    setReport(graded);
    setShowBandReveal(true);

    const timeSpentSec = Math.max(
      10,
      Math.floor((Date.now() - startedAtRef.current) / 1000)
    );
    actions.recordAttempt({
      testId: test.id as TestId,
      skill: test.skill,
      rawScore: graded.rawScore,
      total: graded.total,
      band: graded.band,
      timeSpentSec,
      submittedAt: Date.now(),
      partScores: graded.byPart.map((p) => p.correct),
      partTotals: graded.byPart.map((p) => p.total),
      questions: graded.details.map((d) => ({
        q: d.number,
        part: d.part,
        userAnswer: d.studentAnswer,
        correctAnswer: d.correctAnswer,
        isCorrect: d.isCorrect,
      })),
    });
  }, [test, report, answers]);

  // Countdown timers
  useEffect(() => {
    if (!test || report) return;
    if (test.skill === "reading") {
      if (secondsLeft <= 0) {
        handleFinish();
        return;
      }
      const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
      return () => clearTimeout(id);
    }
    if (test.skill === "listening" && transferSecondsLeft !== null) {
      if (transferSecondsLeft <= 0) {
        handleFinish();
        return;
      }
      const id = setTimeout(
        () => setTransferSecondsLeft((s) => (s !== null ? s - 1 : null)),
        1000
      );
      return () => clearTimeout(id);
    }
  }, [test, report, secondsLeft, transferSecondsLeft, handleFinish]);

  const handleChangeAnswer = useCallback((qNum: number, val: string) => {
    setAnswers((prev) => ({ ...prev, [String(qNum)]: val }));
  }, []);

  const handleToggleMultiTwo = useCallback(
    (q1: number, q2: number, letter: string) => {
      setAnswers((prev) => {
        const k1 = String(q1);
        const k2 = String(q2);
        const cur = [prev[k1], prev[k2]].filter((x): x is string => Boolean(x));
        let next: string[];
        if (cur.includes(letter)) {
          next = cur.filter((x) => x !== letter);
        } else if (cur.length < 2) {
          next = [...cur, letter].sort();
        } else {
          next = [cur[1], letter].sort();
        }
        return {
          ...prev,
          [k1]: next[0] || "",
          [k2]: next[1] || "",
        };
      });
    },
    []
  );

  const handleRetake = () => {
    setAnswers({});
    setHighlights([]);
    setReport(null);
    setShowBandReveal(false);
    setTransferSecondsLeft(null);
    setAudioPartIndex(0);
    setAudioCurrentTime(0);
    setAudioStarted(false);
    startedAtRef.current = Date.now();
    if (test) setSecondsLeft((test.durationMinutes || 60) * 60);
  };

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#09090b] text-zinc-300">
        <span className="font-mono text-xs tracking-wider uppercase">
          CDI Test yuklanmoqda...
        </span>
      </div>
    );
  }

  if (error || !test) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center gap-4 bg-[#09090b] p-6 text-center text-zinc-200">
        <p className="text-sm font-semibold">{error || "Test topilmadi."}</p>
        <button
          type="button"
          onClick={() => router.push("/dashboard/practice")}
          className="cursor-pointer rounded-lg bg-white px-4 py-2 text-xs font-bold text-zinc-950"
        >
          Testlar ro&apos;yxatiga qaytish
        </button>
      </div>
    );
  }

  const isDark = theme === "dark";

  // Result Review Screen (Instant Band Score + 1-40 Answer Sheet for Oddiy Rejim!)
  if (report) {
    return (
      <div className="min-h-screen bg-[#09090b] p-6 text-zinc-100">
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-[#111113] p-6">
            <div>
              <p className="font-mono text-[11px] font-bold tracking-widest text-zinc-400 uppercase">
                ODDIY REJIM · NATIJA HISOBOTI
              </p>
              <h1 className="mt-1 text-2xl font-bold text-white">{test.title}</h1>
              <p className="mt-1 text-xs text-zinc-400">
                {test.skill === "listening" ? "Listening" : "Reading"} ·{" "}
                {report.rawScore} / {report.total} to&apos;g&apos;ri javob
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="rounded-xl border border-zinc-700 bg-[#18181b] px-5 py-3 text-center">
                <p className="font-mono text-[10px] tracking-widest text-zinc-400 uppercase">
                  BAND SCORE
                </p>
                <p
                  data-testid="practice-result-band"
                  className="mt-0.5 flex items-center justify-center gap-1.5 font-mono text-3xl font-extrabold text-white"
                >
                  <Trophy className="h-5 w-5 text-amber-400" />
                  {report.band.toFixed(1)}
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleRetake}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#18181b] px-3.5 py-2 text-xs font-bold text-white hover:border-zinc-400"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Qayta ishlash</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      test.skill === "listening"
                        ? "/dashboard/listening"
                        : "/dashboard/reading"
                    )
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-zinc-200"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Kabinetga qaytish</span>
                </button>
              </div>
            </div>
          </div>

          <TestShareBar
            testUrl={`/test/${test.id}`}
            title={test.title}
            bandScore={report.band}
            className="border-zinc-800 bg-[#111113]"
          />

          <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[#111113]">
            <div className="border-b border-zinc-800 bg-[#18181b] px-4 py-3 font-mono text-xs font-bold uppercase text-zinc-300">
              1–{report.total} Javoblar tahlili
            </div>
            <div className="max-h-[560px] overflow-y-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 bg-[#18181b] font-mono text-[11px] uppercase text-zinc-400">
                  <tr className="border-b border-zinc-800">
                    <th className="px-4 py-2.5">#</th>
                    <th className="px-4 py-2.5">Bo&apos;lim</th>
                    <th className="px-4 py-2.5">Sizning javobingiz</th>
                    <th className="px-4 py-2.5">To&apos;g&apos;ri javob</th>
                    <th className="px-4 py-2.5 text-right">Holat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {report.details.map((row) => (
                    <tr
                      key={row.number}
                      className={row.isCorrect ? "bg-[#0f0f12]" : "bg-red-950/15"}
                    >
                      <td className="px-4 py-2 font-mono font-bold text-zinc-300">
                        {row.number}
                      </td>
                      <td className="px-4 py-2 text-zinc-400">
                        {row.partLabel} · {row.questionType}
                      </td>
                      <td className="px-4 py-2 font-mono font-semibold text-white">
                        {row.studentAnswer || "—"}
                      </td>
                      <td className="px-4 py-2 font-mono font-semibold text-zinc-300">
                        {row.correctAnswer || "—"}
                      </td>
                      <td className="px-4 py-2 text-right">
                        {row.isCorrect ? (
                          <span className="inline-flex items-center gap-1 rounded border border-zinc-700 bg-zinc-800 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                            <Check className="h-3 w-3" />
                            TO&apos;G&apos;RI
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded border border-red-900/70 bg-red-950/40 px-2 py-0.5 font-mono text-[10px] font-bold text-red-300">
                            <X className="h-3 w-3" />
                            XATO
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <BandRevealModal
          open={showBandReveal}
          theme={theme}
          shareUrl={`/test/${test.id}`}
          data={{
            overallBand: report.band,
            singleSkill: test.skill,
            singleRaw: report.rawScore,
            singleTotal: report.total,
            testTitle: test.title,
          }}
          onClose={() => setShowBandReveal(false)}
        />
      </div>
    );
  }

  // Native CDI Exam Shell (Identical to /exam Light + Dark Navy style!)
  return (
    <div
      className={`fixed inset-0 flex h-dvh w-screen flex-col overflow-hidden ${
        isDark ? "bg-[#0b192f] text-[#f1f5f9]" : "bg-white text-[#111827]"
      }`}
    >
      <header
        className={`flex h-14 shrink-0 items-center justify-between border-b px-5 ${
          isDark
            ? "border-[#1e3a63] bg-[#081222] text-[#f1f5f9]"
            : "border-[#e5e7eb] bg-white text-[#111827]"
        }`}
      >
        <div className="flex items-center gap-4">
          <span className="text-xl font-black tracking-tight text-[#dc2626]">
            IELTS<sup className="text-[10px] font-bold">™</sup>
          </span>
          <div>
            <p className="text-xs font-bold">{test.title}</p>
            <p className="text-[11px] opacity-70">
              {candidateName} ·{" "}
              {test.skill === "listening" ? "Listening practice" : "Reading practice"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {test.skill === "reading" && (
            <div
              className={`inline-flex items-center gap-1.5 rounded border px-3 py-1 font-mono text-xs font-bold ${
                isDark
                  ? "border-[#284773] bg-[#102340] text-white"
                  : "border-[#d1d5db] bg-[#f9fafb] text-[#111827]"
              }`}
            >
              <Clock className="h-3.5 w-3.5 opacity-75" />
              <span>{formatClock(secondsLeft)}</span>
            </div>
          )}

          <button
            type="button"
            data-testid="practice-theme-toggle"
            onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-semibold ${
              isDark
                ? "border-[#284773] bg-[#102340] text-white hover:bg-[#163056]"
                : "border-[#d1d5db] bg-white text-[#111827] hover:bg-[#f3f4f6]"
            }`}
          >
            {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            <span>{isDark ? "Light" : "Dark"}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              router.push(
                test.skill === "listening"
                  ? "/dashboard/listening"
                  : "/dashboard/reading"
              )
            }
            className={`inline-flex cursor-pointer items-center gap-1 rounded border px-2.5 py-1 text-xs font-semibold ${
              isDark
                ? "border-[#284773] bg-[#102340] text-zinc-200 hover:text-white"
                : "border-[#d1d5db] bg-white text-[#374151] hover:bg-[#f3f4f6]"
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Chiqish</span>
          </button>
        </div>
      </header>

      {test.skill === "listening" && test.listeningParts ? (
        <ListeningStage
          theme={theme}
          parts={test.listeningParts}
          answers={answers}
          onChangeAnswer={handleChangeAnswer}
          onToggleMultiTwo={handleToggleMultiTwo}
          audioPartIndex={audioPartIndex}
          audioCurrentTime={audioCurrentTime}
          audioStarted={audioStarted}
          transferSecondsLeft={transferSecondsLeft}
          onAudioProgress={(pIdx, sec, started) => {
            setAudioPartIndex(pIdx);
            setAudioCurrentTime(sec);
            setAudioStarted(started);
          }}
          onStartTransferTimer={() => setTransferSecondsLeft(120)}
          onFinishListening={handleFinish}
        />
      ) : test.skill === "reading" && test.readingPassages ? (
        <ReadingStage
          theme={theme}
          passages={test.readingPassages}
          answers={answers}
          onChangeAnswer={handleChangeAnswer}
          onToggleMultiTwo={handleToggleMultiTwo}
          highlights={highlights}
          onChangeHighlights={setHighlights}
          onFinishReading={handleFinish}
        />
      ) : null}
    </div>
  );
}
