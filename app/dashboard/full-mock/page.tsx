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
import { Badge, btnOutline, btnPrimary, Card, PageHeader } from "@/components/ui";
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

      {/* Warm Editorial Hero Card */}
      <StaggerItem>
        <div className="relative overflow-hidden rounded-xl border border-[#E7E5DF] bg-[#FAF9F6] p-6 sm:p-7 dark:border-[#32312D] dark:bg-[#232220]">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3.5">
              <div className="inline-flex items-center gap-2 rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1 text-xs font-medium text-[#47443E] dark:border-[#383631] dark:bg-[#2B2A27] dark:text-[#D1CDC4]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#B91C1C] dark:bg-[#E05263]" />
                <span>Cambridge CDI Full Mock — Week 03 Edition</span>
              </div>

              <p className="text-sm leading-relaxed text-[#615E57] dark:text-[#A8A49B]">
                Haqiqiy imtihon tartibida: avval 4 qismdan iborat Listening (40
                savol), so&apos;ng 60 daqiqalik 3 ta akademik matndan iborat
                Reading (40 savol). Yakunida umumiy va modul kesimida rasmiy 9.0
                Band hisoblanadi.
              </p>

              <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-4">
                {[
                  { icon: Headphones, label: "80 savol", sub: "Listening + Reading" },
                  { icon: Clock, label: "100 daqiqa", sub: "Real taymer" },
                  { icon: Layers, label: "Real CDI", sub: "Split-screen" },
                  { icon: Award, label: "9.0 Band", sub: "Rasmiy shkala" },
                ].map(({ icon: Icon, label, sub }) => (
                  <div
                    key={label}
                    className="rounded-lg border border-[#E7E5DF] bg-white px-3 py-2.5 dark:border-[#32312D] dark:bg-[#1C1C1A]"
                  >
                    <div className="flex items-center gap-1.5">
                      <Icon className="h-3.5 w-3.5 text-[#7D7970] dark:text-[#9E9A90] shrink-0" />
                      <span className="text-xs font-semibold tabular-nums text-[#181715] dark:text-[#F5F4F0]">
                        {label}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#8C887F] dark:text-[#78746C]">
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
                className={cn(btnPrimary, "px-6 py-3 text-sm font-medium")}
              >
                <span className="pointer-events-none">Full Mockni boshlash</span>
                <ArrowRight className="pointer-events-none h-4 w-4" />
              </Link>

              {latestAttempt && (
                <Link
                  href="/dashboard/results"
                  prefetch={true}
                  className={cn(btnOutline, "px-4 py-2 text-xs")}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#B91C1C] dark:text-[#E05263]" />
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
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7E5DF] bg-white text-[#181715] dark:border-[#383631] dark:bg-[#2B2A27] dark:text-[#F5F4F0]">
                <Headphones className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#181715] dark:text-[#F5F4F0]">
                  1-Modul: Listening
                </h3>
                <p className="text-xs text-[#7D7970] dark:text-[#9E9A90]">
                  4 ta qism · 40 ta savol · Real audio
                </p>
              </div>
            </div>
            <Badge tone="neutral">Part 1–4</Badge>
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
                className="flex items-start justify-between gap-3 rounded-lg border border-[#E7E5DF] bg-white p-3 text-xs dark:border-[#32312D] dark:bg-[#1C1C1A]"
              >
                <div>
                  <div className="font-medium text-[#181715] dark:text-[#F5F4F0]">
                    {p.part}: {p.title}
                  </div>
                  <div className="mt-0.5 text-[#7D7970] dark:text-[#8A867E]">
                    {p.type}
                  </div>
                </div>
                <span className="shrink-0 font-medium tabular-nums text-[#615E57] dark:text-[#A8A49B]">
                  10 savol
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card hoverLift className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7E5DF] bg-white text-[#181715] dark:border-[#383631] dark:bg-[#2B2A27] dark:text-[#F5F4F0]">
                <BookOpen className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#181715] dark:text-[#F5F4F0]">
                  2-Modul: Academic Reading
                </h3>
                <p className="text-xs text-[#7D7970] dark:text-[#9E9A90]">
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
                className="flex items-start justify-between gap-3 rounded-lg border border-[#E7E5DF] bg-white p-3 text-xs dark:border-[#32312D] dark:bg-[#1C1C1A]"
              >
                <div>
                  <div className="font-medium text-[#181715] dark:text-[#F5F4F0]">
                    {p.part}: {p.title}
                  </div>
                  <div className="mt-0.5 text-[#7D7970] dark:text-[#8A867E]">
                    {p.type}
                  </div>
                </div>
                <span className="shrink-0 font-medium tabular-nums text-[#615E57] dark:text-[#A8A49B]">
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
            <ShieldCheck className="h-4 w-4 text-[#7D7970] dark:text-[#9E9A90]" />
            <h3 className="text-sm font-semibold text-[#181715] dark:text-[#F5F4F0]">
              CDI Imtihon Standart Qoidalari
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            <div className="rounded-lg border border-[#E7E5DF] bg-white p-3.5 dark:border-[#32312D] dark:bg-[#1C1C1A]">
              <div className="font-medium text-[#181715] dark:text-[#F5F4F0]">
                1. Qat&apos;iy vaqt nazorati
              </div>
              <p className="mt-1 leading-relaxed text-[#615E57] dark:text-[#A8A49B]">
                Listening audio tezligida davom etadi. Reading qismida aniq 60
                daqiqalik teskari taymer ishlaydi.
              </p>
            </div>
            <div className="rounded-lg border border-[#E7E5DF] bg-white p-3.5 dark:border-[#32312D] dark:bg-[#1C1C1A]">
              <div className="font-medium text-[#181715] dark:text-[#F5F4F0]">
                2. Matn ajratgich (Highlight)
              </div>
              <p className="mt-1 leading-relaxed text-[#615E57] dark:text-[#A8A49B]">
                Reading matnlarida kerakli jumlalarni belgilab, Highlight yoki
                eslatma qo&apos;shishingiz mumkin.
              </p>
            </div>
            <div className="rounded-lg border border-[#E7E5DF] bg-white p-3.5 dark:border-[#32312D] dark:bg-[#1C1C1A]">
              <div className="font-medium text-[#181715] dark:text-[#F5F4F0]">
                3. Xatolar chuqur tahlili
              </div>
              <p className="mt-1 leading-relaxed text-[#615E57] dark:text-[#A8A49B]">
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
