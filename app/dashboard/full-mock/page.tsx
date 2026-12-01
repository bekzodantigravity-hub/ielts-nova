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
import { Badge, btnPrimary, Card, PageHeader } from "@/components/ui";
import { useAppState } from "@/lib/store";
import { cn } from "@/lib/utils";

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
    <StaggerContainer className="space-y-6">
      <PageHeader
        eyebrow="Rasmiy Computer-Delivered IELTS"
        title="To'liq Full Mock Imtihoni"
        subtitle="Listening (40 savol) va Academic Reading (40 savol) ketma-ket — rasmiy Cambridge CDI tizimi asosidagi to'liq 100 daqiqalik simulyator."
      />

      {/* Obsidian / Executive Hero Card */}
      <StaggerItem>
        <div className="relative overflow-hidden rounded-xl border border-zinc-200/80 bg-zinc-50 p-6 sm:p-7 dark:border-white/[0.08] dark:bg-[#16161A]">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3.5">
              <div className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Cambridge CDI Full Mock — Week 03 Edition</span>
              </div>

              <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                Haqiqiy imtihon tartibida: avval 4 qismdan iborat Listening (40
                savol), so&apos;ng 60 daqiqalik 3 ta akademik matndan iborat
                Reading (40 savol). Yakunida umumiy va modul kesimida rasmiy 9.0
                Band hisoblanadi.
              </p>

              {/* 4 Compact Status Metrics */}
              <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-4">
                {[
                  { icon: Headphones, label: "80 savol", sub: "Listening + Reading" },
                  { icon: Clock, label: "100 daqiqa", sub: "Real taymer" },
                  { icon: Layers, label: "Real CDI", sub: "Split-screen" },
                  { icon: Award, label: "9.0 Band", sub: "Rasmiy shkala" },
                ].map(({ icon: Icon, label, sub }) => (
                  <div
                    key={label}
                    className="rounded-lg border border-zinc-200/80 bg-white px-3 py-2.5 dark:border-white/[0.06] dark:bg-[#111114]"
                  >
                    <div className="flex items-center gap-1.5">
                      <Icon className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span className="text-xs font-semibold tabular-nums text-zinc-950 dark:text-white">
                        {label}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-500">
                      {sub}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-2.5">
              <Link
                href="/test/full-mock-1"
                prefetch={true}
                className={cn(btnPrimary, "px-6 py-3 text-sm font-semibold")}
              >
                <span className="pointer-events-none">
                  To&apos;liq Full Mockni Boshlash
                </span>
                <ArrowRight className="pointer-events-none h-4 w-4" />
              </Link>

              {latestAttempt && (
                <Link
                  href="/dashboard/results"
                  prefetch={true}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-white/[0.08] dark:bg-[#1C1C21] dark:text-zinc-300 dark:hover:text-white"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-blue-500" />
                  <span className="tabular-nums">
                    Avvalgi natija: Band {latestAttempt.band.toFixed(1)}
                  </span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </StaggerItem>

      {/* Module 1 & Module 2 */}
      <StaggerItem className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card hoverLift className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                <Headphones className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                  1-Modul: Listening
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  4 ta qism · 40 ta savol · Real audio
                </p>
              </div>
            </div>
            <Badge tone="blue">Part 1–4</Badge>
          </div>

          <div className="mt-4 space-y-2">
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
                className="flex items-start justify-between gap-3 rounded-lg border border-zinc-200/70 bg-white p-3 text-xs dark:border-white/[0.06] dark:bg-[#111114]"
              >
                <div>
                  <div className="font-medium text-zinc-900 dark:text-zinc-100">
                    {p.part}: {p.title}
                  </div>
                  <div className="mt-0.5 text-zinc-500 dark:text-zinc-500">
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

        <Card hoverLift className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                <BookOpen className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                  2-Modul: Academic Reading
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  3 ta matn · 40 ta savol · 60 daqiqa
                </p>
              </div>
            </div>
            <Badge tone="neutral">Passage 1–3</Badge>
          </div>

          <div className="mt-4 space-y-2">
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
                className="flex items-start justify-between gap-3 rounded-lg border border-zinc-200/70 bg-white p-3 text-xs dark:border-white/[0.06] dark:bg-[#111114]"
              >
                <div>
                  <div className="font-medium text-zinc-900 dark:text-zinc-100">
                    {p.part}: {p.title}
                  </div>
                  <div className="mt-0.5 text-zinc-500 dark:text-zinc-500">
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
        <Card className="p-5 sm:p-6">
          <div className="mb-3.5 flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
              CDI Imtihon Standart Qoidalari
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            <div className="rounded-lg border border-zinc-200/70 bg-white p-3.5 dark:border-white/[0.06] dark:bg-[#111114]">
              <div className="font-medium text-zinc-900 dark:text-zinc-100">
                1. Qat&apos;iy vaqt nazorati
              </div>
              <p className="mt-1 leading-relaxed text-zinc-500 dark:text-zinc-400">
                Listening audio tezligida davom etadi. Reading qismida aniq 60
                daqiqalik teskari taymer ishlaydi.
              </p>
            </div>
            <div className="rounded-lg border border-zinc-200/70 bg-white p-3.5 dark:border-white/[0.06] dark:bg-[#111114]">
              <div className="font-medium text-zinc-900 dark:text-zinc-100">
                2. Matn ajratgich (Highlight)
              </div>
              <p className="mt-1 leading-relaxed text-zinc-500 dark:text-zinc-400">
                Reading matnlarida kerakli jumlalarni belgilab, Highlight yoki
                eslatma qo&apos;shishingiz mumkin.
              </p>
            </div>
            <div className="rounded-lg border border-zinc-200/70 bg-white p-3.5 dark:border-white/[0.06] dark:bg-[#111114]">
              <div className="font-medium text-zinc-900 dark:text-zinc-100">
                3. Xatolar chuqur tahlili
              </div>
              <p className="mt-1 leading-relaxed text-zinc-500 dark:text-zinc-400">
                Imtihon topshirilgach, har bir savol bo&apos;yicha xato sababi
                va matndagi isbot ko&apos;rsatiladi.
              </p>
            </div>
          </div>
        </Card>
      </StaggerItem>
    </StaggerContainer>
  );
}
