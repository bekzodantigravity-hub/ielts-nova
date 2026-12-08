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
import { TestShareBar } from "@/components/test-share-bar";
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

      {/* Crisp Elevated Hero Card */}
      <StaggerItem>
        <div className="relative overflow-hidden rounded-xl border border-[var(--lt-border-card)] bg-[var(--lt-surface)] p-6 shadow-[0_2px_8px_rgba(68,52,26,0.05)] sm:p-7 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:shadow-none">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-3xl space-y-3.5">
              <div className="inline-flex items-center gap-2 rounded-lg bg-[var(--lt-accent-tint)] px-2.5 py-1 text-xs font-semibold text-[var(--lt-accent-soft-text)] dark:bg-[var(--dt-accent-tint)] dark:text-[var(--dt-accent-soft-text)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-hover)]" />
                <span>Cambridge CDI Full Mock — Week 03 Edition</span>
              </div>

              <p className="text-sm leading-relaxed text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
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
                    className="rounded-lg border border-[var(--lt-border-well)] bg-[var(--lt-well)] px-3 py-2.5 dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)]"
                  >
                    <div className="flex items-center gap-1.5">
                      <Icon className="h-3.5 w-3.5 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-hover)] shrink-0" />
                      <span className="text-xs font-semibold tabular-nums text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                        {label}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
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
                <span className="pointer-events-none">Full Mockni boshlash</span>
                <ArrowRight className="pointer-events-none h-4 w-4" />
              </Link>

              {latestAttempt && (
                <Link
                  href="/dashboard/results"
                  prefetch={true}
                  className={cn(btnOutline, "px-4 py-2 text-xs")}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="tabular-nums">
                    Avvalgi natija: Band {latestAttempt.band.toFixed(1)}
                  </span>
                </Link>
              )}

              <TestShareBar
                testUrl="/test/full-mock-1"
                title="IELTS Nova — Official Cambridge CDI Full Mock (80 savol)"
                compact
              />
            </div>
          </div>
        </div>
      </StaggerItem>

      {/* Module 1 & Module 2 */}
      <StaggerItem className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card hoverLift className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--lt-accent-tint)] text-[var(--lt-accent-text)] dark:bg-[var(--dt-accent-tint)] dark:text-[var(--dt-accent-text)]">
                <Headphones className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                  1-Modul: Listening
                </h3>
                <p className="text-xs text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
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
                className="flex items-start justify-between gap-3 rounded-lg border border-[var(--lt-border-well)] bg-[var(--lt-well)] p-3 text-xs dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)]"
              >
                <div>
                  <div className="font-medium text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                    {p.part}: {p.title}
                  </div>
                  <div className="mt-0.5 text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                    {p.type}
                  </div>
                </div>
                <span className="shrink-0 font-semibold tabular-nums text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">
                  10 savol
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card hoverLift className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--lt-canvas)] text-[var(--lt-text-2)] dark:bg-[var(--dt-elevated)] dark:text-[var(--dt-accent-soft-text)]">
                <BookOpen className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                  2-Modul: Academic Reading
                </h3>
                <p className="text-xs text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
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
                className="flex items-start justify-between gap-3 rounded-lg border border-[var(--lt-border-well)] bg-[var(--lt-well)] p-3 text-xs dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)]"
              >
                <div>
                  <div className="font-medium text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                    {p.part}: {p.title}
                  </div>
                  <div className="mt-0.5 text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                    {p.type}
                  </div>
                </div>
                <span className="shrink-0 font-semibold tabular-nums text-[var(--lt-accent-soft-text)] dark:text-[var(--dt-accent-soft-text)]">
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
            <ShieldCheck className="h-4 w-4 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-hover)]" />
            <h3 className="text-sm font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
              CDI Imtihon Standart Qoidalari
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            <div className="rounded-lg border border-[var(--lt-border-well)] bg-[var(--lt-well)] p-3.5 dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)]">
              <div className="font-medium text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                1. Qat&apos;iy vaqt nazorati
              </div>
              <p className="mt-1 leading-relaxed text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
                Listening audio tezligida davom etadi. Reading qismida aniq 60
                daqiqalik teskari taymer ishlaydi.
              </p>
            </div>
            <div className="rounded-lg border border-[var(--lt-border-well)] bg-[var(--lt-well)] p-3.5 dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)]">
              <div className="font-medium text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                2. Matn ajratgich (Highlight)
              </div>
              <p className="mt-1 leading-relaxed text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
                Reading matnlarida kerakli jumlalarni belgilab, Highlight yoki
                eslatma qo&apos;shishingiz mumkin.
              </p>
            </div>
            <div className="rounded-lg border border-[var(--lt-border-well)] bg-[var(--lt-well)] p-3.5 dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)]">
              <div className="font-medium text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                3. Xatolar chuqur tahlili
              </div>
              <p className="mt-1 leading-relaxed text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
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
