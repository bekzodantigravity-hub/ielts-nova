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
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import FullMockLoading from "./loading";
import { StaggerContainer, StaggerItem } from "@/components/motion";
import { Badge, btnCrimson, Card, PageHeader } from "@/components/ui";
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
  const fullMockAttempts = state.attempts.filter((a) => a.testId === "full-mock-1");
  const latestAttempt = fullMockAttempts[0] || null;

  return (
    <StaggerContainer className="space-y-6">
      <PageHeader
        eyebrow="OFFICIAL COMPUTER-DELIVERED IELTS"
        title="IELTS To'liq Full Mock (80 Savol)"
        subtitle="Listening (40 savol) va Academic Reading (40 savol) ketma-ket — rasmiy Cambridge CDI tizimi asosidagi to'liq 100 daqiqalik simulyator."
      />

      {/* Executive Obsidian Examination Banner */}
      <StaggerItem>
        <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-[#0C0C0E] text-white shadow-sm">
          <div className="h-[2px] w-full bg-[#C8102E]" />
          <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-400">
                <span className="inline-flex items-center gap-1.5 text-white">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C8102E]" />
                  FULL CDI EXAMINATION
                </span>
                <span>/</span>
                <span>80 Savol · 100 Daqiqa · 2 Modul</span>
              </div>

              <h2 className="text-2xl font-bold tracking-[-0.03em] text-white sm:text-3xl">
                Cambridge CDI Full Mock — Week 03 Edition
              </h2>

              <p className="text-sm leading-relaxed text-zinc-400">
                Haqiqiy imtihon tartibida: avval 4 qismdan iborat Listening (40 savol),
                so&apos;ng 60 daqiqalik 3 ta akademik matndan iborat Reading (40 savol).
                Yakunida umumiy va modul kesimida rasmiy 9.0 Band ballar hisoblanadi.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                {[
                  { icon: Headphones, text: "40 ta Listening savoli" },
                  { icon: BookOpen, text: "40 ta Reading savoli" },
                  { icon: Clock, text: "Real imtihon taymeri" },
                  { icon: Award, text: "Rasmiy 9.0 Band shkalasi" },
                ].map(({ icon: Icon, text }) => (
                  <span
                    key={text}
                    className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900/90 px-2.5 py-1 text-xs font-medium text-zinc-300"
                  >
                    <Icon className="h-3.5 w-3.5 text-zinc-400" />
                    {text}
                  </span>
                ))}
              </div>
            </div>

            {/* Launch CTA */}
            <div className="flex shrink-0 flex-col gap-2.5">
              <Link
                href="/test/full-mock-1"
                prefetch={true}
                className={cn(btnCrimson, "px-6 py-3.5 text-sm font-semibold")}
              >
                <Layers className="pointer-events-none h-4 w-4" />
                <span className="pointer-events-none">Full Mockni Boshlash</span>
                <ArrowRight className="pointer-events-none h-4 w-4" />
              </Link>

              {latestAttempt && (
                <Link
                  href="/dashboard/results"
                  prefetch={true}
                  className="relative z-20 cursor-pointer inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white"
                >
                  <CheckCircle2 className="pointer-events-none h-3.5 w-3.5 text-[#C8102E]" />
                  <span className="pointer-events-none">
                    Avvalgi natija: Band {latestAttempt.band.toFixed(1)}
                  </span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </StaggerItem>

      {/* Structure Overview: 2 Panels */}
      <StaggerItem className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950">
                <Headphones className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  1-Modul: Listening
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  4 ta qism · 40 ta savol · Real audio
                </p>
              </div>
            </div>
            <Badge tone="crimson" mono>
              Part 1–4
            </Badge>
          </div>

          <div className="mt-5 space-y-2">
            {[
              {
                part: "Part 1 (Q1–10)",
                title: "Accommodation & Parking Enquiry",
                type: "Note Completion & Form Filling",
              },
              {
                part: "Part 2 (Q11–20)",
                title: "Community Facilities & Map",
                type: "Multiple Choice & Map Labelling",
              },
              {
                part: "Part 3 (Q21–30)",
                title: "Academic Project & Seminar",
                type: "Matching & Multiple Choice",
              },
              {
                part: "Part 4 (Q31–40)",
                title: "Industrial Materials & Technology",
                type: "One Word Only Lecture Notes",
              },
            ].map((p) => (
              <div
                key={p.part}
                className="flex items-start justify-between gap-3 rounded-lg border border-zinc-200/80 bg-zinc-50/70 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-900/50"
              >
                <div>
                  <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {p.part}: {p.title}
                  </div>
                  <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    {p.type}
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                  10 savol
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100">
                <BookOpen className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                  2-Modul: Academic Reading
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  3 ta matn · 40 ta savol · 60 daqiqa
                </p>
              </div>
            </div>
            <Badge tone="neutral" mono>
              Passage 1–3
            </Badge>
          </div>

          <div className="mt-5 space-y-2">
            {[
              {
                part: "Passage 1 (Q1–13)",
                title: "An early cultural tourist",
                type: "True/False/Not Given & Notes Completion",
                count: 13,
              },
              {
                part: "Passage 2 (Q14–26)",
                title: "The clustering of IT companies",
                type: "Information Matching & Summary",
                count: 13,
              },
              {
                part: "Passage 3 (Q27–40)",
                title: "What is social history?",
                type: "Matching Features, Yes/No & Multiple Choice",
                count: 14,
              },
            ].map((p) => (
              <div
                key={p.part}
                className="flex items-start justify-between gap-3 rounded-lg border border-zinc-200/80 bg-zinc-50/70 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-900/50"
              >
                <div>
                  <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {p.part}: {p.title}
                  </div>
                  <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    {p.type}
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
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
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              CDI Imtihon Standart Qoidalari
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-xs">
            <div className="rounded-lg border border-zinc-200/80 bg-zinc-50/60 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/50">
              <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                1. Qat&apos;iy vaqt nazorati
              </div>
              <p className="mt-1 leading-relaxed text-zinc-500 dark:text-zinc-400">
                Listening audio tezligida davom etadi. Reading qismida aniq 60 daqiqalik teskari hisoblagich ishlaydi.
              </p>
            </div>

            <div className="rounded-lg border border-zinc-200/80 bg-zinc-50/60 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/50">
              <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                2. Matn ajratgich (Highlight)
              </div>
              <p className="mt-1 leading-relaxed text-zinc-500 dark:text-zinc-400">
                Reading matnlarida kerakli jumlalarni sichqoncha bilan belgilab, &quot;Highlight&quot; yoki &quot;Note&quot; qo&apos;shishingiz mumkin.
              </p>
            </div>

            <div className="rounded-lg border border-zinc-200/80 bg-zinc-50/60 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/50">
              <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                3. Xatolar chuqur tahlili
              </div>
              <p className="mt-1 leading-relaxed text-zinc-500 dark:text-zinc-400">
                Imtihon topshirilgach, har bir savol bo&apos;yicha xato sababi va matndagi dalil batafsil ko&apos;rsatiladi.
              </p>
            </div>
          </div>
        </Card>
      </StaggerItem>
    </StaggerContainer>
  );
}
