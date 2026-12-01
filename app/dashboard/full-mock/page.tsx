"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Headphones,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import FullMockLoading from "./loading";
import { StaggerContainer, StaggerItem } from "@/components/motion";
import { Badge, Card, PageHeader } from "@/components/ui";
import { useAppState } from "@/lib/store";

export default function FullMockPage() {
  return (
    <Suspense fallback={<FullMockLoading />}>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.14, ease: "easeOut" }}
      >
        <FullMockContent />
      </motion.div>
    </Suspense>
  );
}

function FullMockContent() {
  const state = useAppState();
  const fullMockAttempts = state.attempts.filter(
    (a) => a.testId === "full-mock-1"
  );
  const latestAttempt = fullMockAttempts[0] || null;

  return (
    <StaggerContainer className="space-y-7">
      <PageHeader
        eyebrow="Rasmiy Computer-Delivered IELTS"
        title="To'liq Full Mock Imtihoni"
        subtitle="Listening (40 savol) va Academic Reading (40 savol) ketma-ket — rasmiy Cambridge CDI tizimi asosidagi to'liq 100 daqiqalik simulyator."
      />

      {/* Executive Deep Navy-Indigo Mesh Hero Card */}
      <StaggerItem>
        <div className="relative overflow-hidden rounded-2xl border border-indigo-400/20 bg-gradient-to-br from-[#0F172A] via-[#132247] to-[#1E3A8A] p-7 text-white shadow-[0_12px_36px_-12px_rgba(30,58,138,0.45)] sm:p-9">
          {/* Subtle atmospheric mesh sheen */}
          <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-blue-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-indigo-400/15 blur-3xl" />

          <div className="relative z-10 flex flex-col justify-between gap-7 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-blue-100 backdrop-blur-xs">
                <Sparkles className="h-3.5 w-3.5 text-blue-300" />
                <span>To&apos;liq rasmiy CDI format</span>
              </div>

              <h2 className="text-2xl font-bold tracking-[-0.025em] text-white sm:text-3xl">
                Cambridge CDI Full Mock — Week 03 Edition
              </h2>

              <p className="text-[14.5px] leading-relaxed text-blue-100/80">
                Haqiqiy imtihon tartibida: avval 4 qismdan iborat Listening (40
                savol), so&apos;ng 60 daqiqalik 3 ta akademik matndan iborat
                Reading (40 savol). Yakunida umumiy va modul kesimida rasmiy 9.0
                Band hisoblanadi.
              </p>

              {/* 4 Clean Icon Metrics */}
              <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-4">
                {[
                  { icon: Headphones, label: "80 savol", sub: "Listening + Reading" },
                  { icon: Clock, label: "100 daqiqa", sub: "Real taymer" },
                  { icon: Layers, label: "Real CDI", sub: "Split-screen + Highlight" },
                  { icon: Award, label: "9.0 Band", sub: "Rasmiy shkala" },
                ].map(({ icon: Icon, label, sub }) => (
                  <div
                    key={label}
                    className="rounded-xl border border-white/10 bg-white/[0.07] px-3.5 py-2.5 backdrop-blur-xs"
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-blue-300 shrink-0" />
                      <span className="text-xs font-semibold tabular-nums text-white">
                        {label}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-blue-100/70">
                      {sub}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Single Tactile Executive CTA */}
            <div className="flex shrink-0 flex-col gap-3">
              <Link
                href="/test/full-mock-1"
                prefetch={true}
                className="btn-sheen relative z-20 cursor-pointer inline-flex items-center justify-center gap-2.5 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-slate-900 shadow-lg shadow-slate-950/20 transition-all duration-150 hover:bg-blue-50 hover:shadow-xl"
              >
                <span className="pointer-events-none">Full Mockni Boshlash</span>
                <ArrowRight className="pointer-events-none h-4 w-4 text-blue-600" />
              </Link>

              {latestAttempt && (
                <Link
                  href="/dashboard/results"
                  prefetch={true}
                  className="relative z-20 cursor-pointer inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-medium text-blue-50 transition-colors hover:bg-white/15"
                >
                  <CheckCircle2 className="pointer-events-none h-3.5 w-3.5 text-blue-300" />
                  <span className="pointer-events-none tabular-nums">
                    Avvalgi natija: Band {latestAttempt.band.toFixed(1)}
                  </span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </StaggerItem>

      {/* Structure Overview: 2 Premium Module Cards */}
      <StaggerItem className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Module 1: Listening */}
        <Card hoverLift className="p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                <Headphones className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                  1-Modul: Listening
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  4 ta qism · 40 ta savol · Real audio
                </p>
              </div>
            </div>
            <Badge tone="blue">Part 1–4</Badge>
          </div>

          <div className="mt-5 space-y-2.5">
            {[
              {
                part: "Part 1 (1–10)",
                title: "Accommodation & Parking Enquiry",
                type: "Note Completion & Form Filling",
              },
              {
                part: "Part 2 (11–20)",
                title: "Community Facilities & Map",
                type: "Multiple Choice & Map Labelling",
              },
              {
                part: "Part 3 (21–30)",
                title: "Academic Project & Seminar",
                type: "Matching & Multiple Choice",
              },
              {
                part: "Part 4 (31–40)",
                title: "Industrial Materials & Technology",
                type: "One Word Only Lecture Notes",
              },
            ].map((p) => (
              <div
                key={p.part}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 text-xs transition-colors hover:border-blue-200/70 dark:border-white/[0.06] dark:bg-white/[0.03] dark:hover:border-blue-500/25"
              >
                <div>
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {p.part}: {p.title}
                  </div>
                  <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                    {p.type}
                  </div>
                </div>
                <span className="shrink-0 font-medium tabular-nums text-blue-600 dark:text-blue-400">
                  10 savol
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Module 2: Reading */}
        <Card hoverLift className="p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                <BookOpen className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                  2-Modul: Academic Reading
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  3 ta matn · 40 ta savol · 60 daqiqa
                </p>
              </div>
            </div>
            <Badge tone="neutral">Passage 1–3</Badge>
          </div>

          <div className="mt-5 space-y-2.5">
            {[
              {
                part: "Passage 1 (1–13)",
                title: "An early cultural tourist",
                type: "True/False/Not Given & Notes Completion",
                count: 13,
              },
              {
                part: "Passage 2 (14–26)",
                title: "The clustering of IT companies",
                type: "Information Matching & Summary",
                count: 13,
              },
              {
                part: "Passage 3 (27–40)",
                title: "What is social history?",
                type: "Matching Features, Yes/No & Multiple Choice",
                count: 14,
              },
            ].map((p) => (
              <div
                key={p.part}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 text-xs transition-colors hover:border-blue-200/70 dark:border-white/[0.06] dark:bg-white/[0.03] dark:hover:border-blue-500/25"
              >
                <div>
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {p.part}: {p.title}
                  </div>
                  <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                    {p.type}
                  </div>
                </div>
                <span className="shrink-0 font-medium tabular-nums text-indigo-600 dark:text-indigo-400">
                  {p.count} savol
                </span>
              </div>
            ))}
          </div>
        </Card>
      </StaggerItem>

      {/* CDI Guidelines */}
      <StaggerItem>
        <Card className="p-6">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <h3 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              CDI Imtihon Standart Qoidalari
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-xs">
            <div className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                1. Qat&apos;iy vaqt nazorati
              </div>
              <p className="mt-1.5 leading-relaxed text-slate-500 dark:text-slate-400">
                Listening audio tezligida davom etadi. Reading qismida aniq 60
                daqiqalik teskari taymer ishlaydi.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                2. Matn ajratgich (Highlight)
              </div>
              <p className="mt-1.5 leading-relaxed text-slate-500 dark:text-slate-400">
                Reading matnlarida kerakli jumlalarni belgilab, Highlight yoki
                eslatma (Note) qo&apos;shishingiz mumkin.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                3. Xatolar chuqur tahlili
              </div>
              <p className="mt-1.5 leading-relaxed text-slate-500 dark:text-slate-400">
                Imtihon topshirilgach, har bir savol bo&apos;yicha xato sababi
                va matndagi isbot batafsil ko&apos;rsatiladi.
              </p>
            </div>
          </div>
        </Card>
      </StaggerItem>
    </StaggerContainer>
  );
}
