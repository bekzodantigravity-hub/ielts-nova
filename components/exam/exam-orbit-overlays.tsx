"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BookOpen,
  Check,
  Copy,
  Headphones,
  LockOpen,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  buildAbsoluteTestUrl,
  buildTelegramShareUrl,
  copyTextSafely,
} from "@/components/test-share-bar";

export type OrbitOverlayTheme = "light" | "dark";

export interface BandRevealData {
  overallBand: number;
  listeningBand?: number | null;
  listeningRaw?: number | null;
  readingBand?: number | null;
  readingRaw?: number | null;
  singleSkill?: "listening" | "reading" | "writing" | "speaking" | "full";
  singleRaw?: number | null;
  singleTotal?: number | null;
  testTitle?: string;
  candidateName?: string;
}

export function getCandidateInitials(name: string): string {
  const cleaned = String(name || "")
    .trim()
    .replace(/\s+/g, " ");
  if (!cleaned) return "IN";
  const parts = cleaned.split(" ").filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

function getBandDescriptor(band: number): string {
  if (band >= 8.5) return "Expert User";
  if (band >= 7.5) return "Very Good User";
  if (band >= 6.5) return "Good User";
  if (band >= 5.5) return "Competent User";
  if (band >= 4.5) return "Modest User";
  return "Developing User";
}

function getPalette(theme: OrbitOverlayTheme) {
  if (theme === "dark") {
    return {
      backdrop: "rgba(10, 21, 37, 0.88)",
      cardBg: "#13233A",
      cardBorder: "#243B5A",
      cardShadow: "0 28px 72px rgba(3, 9, 20, 0.72)",
      innerBg: "#091322",
      innerBorder: "#2A4263",
      trackRing: "rgba(59, 130, 246, 0.24)",
      textPrimary: "#F8FAFC",
      textSecondary: "#CBD5E1",
      textMuted: "#8BA0BD",
      accentBadgeBg: "rgba(59, 130, 246, 0.16)",
      accentBadgeBorder: "rgba(96, 165, 250, 0.35)",
      accentBadgeText: "#93C5FD",
      closeBtnBg: "#1A2E4C",
      closeBtnBorder: "#2E4A73",
      closeBtnText: "#F8FAFC",
      pillColors: ["#3B82F6", "#38BDF8", "#F59E0B", "#10B981"],
      verifiedBg: "#10B981",
      verifiedRing: "rgba(16, 185, 129, 0.28)",
      verifiedPillBg: "rgba(16, 185, 129, 0.14)",
      verifiedPillBorder: "rgba(16, 185, 129, 0.38)",
      verifiedPillText: "#6EE7B7",
      ctaBg: "#F8FAFC",
      ctaText: "#0A1525",
    };
  }
  // Light Mode — Warm Sand palette
  return {
    backdrop: "rgba(239, 232, 216, 0.88)",
    cardBg: "#F8F4EA",
    cardBorder: "#DCD2BC",
    cardShadow: "0 24px 64px rgba(68, 52, 26, 0.16)",
    innerBg: "#F3EDE0",
    innerBorder: "#CFC3A9",
    trackRing: "rgba(180, 83, 9, 0.20)",
    textPrimary: "#1E1A14",
    textSecondary: "#4A4235",
    textMuted: "#786D5B",
    accentBadgeBg: "rgba(180, 83, 9, 0.11)",
    accentBadgeBorder: "rgba(180, 83, 9, 0.28)",
    accentBadgeText: "#92400E",
    closeBtnBg: "#EFE8D8",
    closeBtnBorder: "#CFC3A9",
    closeBtnText: "#1E1A14",
    pillColors: ["#B45309", "#2563EB", "#059669", "#29231B"],
    verifiedBg: "#059669",
    verifiedRing: "rgba(5, 150, 105, 0.22)",
    verifiedPillBg: "rgba(5, 150, 105, 0.11)",
    verifiedPillBorder: "rgba(5, 150, 105, 0.32)",
    verifiedPillText: "#047857",
    ctaBg: "#29231B",
    ctaText: "#F8F4EA",
  };
}

// ============================================================================
// 1. EXAM START ORBIT OVERLAY (0.9s 4-pill orbit + initials -> 0.4s verified)
// ============================================================================
interface ExamStartOrbitOverlayProps {
  open: boolean;
  candidateName: string;
  theme: OrbitOverlayTheme;
  subtitle?: string;
  onComplete: () => void;
}

const ORBIT_ANGLES = [0, 90, 180, 270] as const;

export function ExamStartOrbitOverlay({
  open,
  candidateName,
  theme,
  subtitle,
  onComplete,
}: ExamStartOrbitOverlayProps) {
  const [phase, setPhase] = useState<"orbit" | "verified">("orbit");
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!open) {
      setPhase("orbit");
      return;
    }
    setPhase("orbit");
    const tVerify = window.setTimeout(() => {
      setPhase("verified");
    }, 900);
    const tDone = window.setTimeout(() => {
      onCompleteRef.current();
    }, 1340);

    return () => {
      window.clearTimeout(tVerify);
      window.clearTimeout(tDone);
    };
  }, [open]);

  const initials = useMemo(
    () => getCandidateInitials(candidateName),
    [candidateName]
  );
  const p = getPalette(theme);
  const radius = 56;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="exam-start-orbit-overlay"
          data-testid="exam-start-orbit-overlay"
          data-phase={phase}
          data-theme={theme}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          style={{ backgroundColor: p.backdrop }}
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            style={{
              backgroundColor: p.cardBg,
              borderColor: p.cardBorder,
              boxShadow: p.cardShadow,
            }}
            className="relative flex w-full max-w-sm flex-col items-center rounded-2xl border px-7 py-9 text-center"
          >
            {/* Orbit Stage */}
            <div className="relative flex h-36 w-36 items-center justify-center">
              {/* Precision orbit track ring */}
              <motion.div
                animate={{
                  scale: phase === "verified" ? 0.82 : 1,
                  opacity: phase === "verified" ? 0 : 1,
                }}
                transition={{ duration: 0.24, ease: "easeOut" }}
                style={{ borderColor: p.trackRing }}
                className="pointer-events-none absolute h-[112px] w-[112px] rounded-full border border-dashed"
              />

              {/* 4 small pills orbiting at 90 deg spacing around the center */}
              <motion.div
                initial={{ rotate: 0 }}
                animate={{
                  rotate: phase === "orbit" ? 360 : 410,
                }}
                transition={{
                  duration: phase === "orbit" ? 0.9 : 0.24,
                  ease: [0.42, 0.08, 0.58, 0.95],
                }}
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                {ORBIT_ANGLES.map((deg, idx) => {
                  const rad = (deg * Math.PI) / 180;
                  const x = Math.cos(rad) * radius;
                  const y = Math.sin(rad) * radius;
                  return (
                    <motion.span
                      key={deg}
                      initial={{ x, y, scale: 0.6, opacity: 0 }}
                      animate={
                        phase === "orbit"
                          ? { x, y, scale: 1, opacity: 1 }
                          : { x: 0, y: 0, scale: 0.2, opacity: 0 }
                      }
                      transition={{
                        duration: phase === "orbit" ? 0.22 : 0.22,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      style={{
                        backgroundColor: p.pillColors[idx],
                        rotate: `${deg + 90}deg`,
                        boxShadow: `0 0 12px ${p.pillColors[idx]}66`,
                      }}
                      className="absolute h-2.5 w-5 rounded-full"
                    />
                  );
                })}
              </motion.div>

              {/* Center Medallion: Candidate Initials -> Green Verified Unlock Circle */}
              <AnimatePresence mode="wait">
                {phase === "orbit" ? (
                  <motion.div
                    key="initials-core"
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.55, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    style={{
                      backgroundColor: p.innerBg,
                      borderColor: p.innerBorder,
                      color: p.textPrimary,
                    }}
                    className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full border-2 font-mono text-xl font-black tracking-tight shadow-sm"
                  >
                    {initials}
                  </motion.div>
                ) : (
                  <motion.div
                    key="verified-core"
                    data-testid="exam-start-verified-badge"
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{
                      type: "spring",
                      stiffness: 420,
                      damping: 22,
                    }}
                    style={{
                      backgroundColor: p.verifiedBg,
                      boxShadow: `0 0 0 10px ${p.verifiedRing}`,
                    }}
                    className="relative z-10 flex h-[72px] w-[72px] items-center justify-center rounded-full text-white"
                  >
                    <LockOpen className="h-7 w-7 stroke-[2.3]" />
                    <span className="absolute -right-0.5 -bottom-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-emerald-600 text-white shadow">
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Candidate Name & Status */}
            <p
              style={{ color: p.textPrimary }}
              className="mt-4 max-w-full truncate text-base font-extrabold tracking-tight"
            >
              {candidateName.trim() || "IELTS Nomzod"}
            </p>

            <div className="mt-2.5 min-h-[30px]">
              <AnimatePresence mode="wait">
                {phase === "orbit" ? (
                  <motion.p
                    key="checking-label"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                    style={{ color: p.textMuted }}
                    className="text-xs font-medium"
                  >
                    {subtitle || "Nomzod profili tayyorlanmoqda..."}
                  </motion.p>
                ) : (
                  <motion.span
                    key="verified-label"
                    initial={{ opacity: 0, y: 6, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.18 }}
                    style={{
                      backgroundColor: p.verifiedPillBg,
                      borderColor: p.verifiedPillBorder,
                      color: p.verifiedPillText,
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold"
                  >
                    <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                    <span>Tasdiqlandi • Imtihon boshlanmoqda</span>
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ============================================================================
// 2. LISTENING -> READING MODULE TRANSITION OVERLAY (1.2s, 4 orbiting dots)
// ============================================================================
interface ModuleTransitionOverlayProps {
  open: boolean;
  theme: OrbitOverlayTheme;
  fromLabel?: string;
  toLabel?: string;
  onComplete: () => void;
}

export function ModuleTransitionOverlay({
  open,
  theme,
  fromLabel = "Listening yakunlandi",
  toLabel = "Academic Reading tayyorlanmoqda",
  onComplete,
}: ModuleTransitionOverlayProps) {
  const [step, setStep] = useState<"done" | "prep" | "fade">("done");
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!open) {
      setStep("done");
      return;
    }
    setStep("done");
    const tPrep = window.setTimeout(() => setStep("prep"), 520);
    const tFade = window.setTimeout(() => setStep("fade"), 1020);
    const tEnd = window.setTimeout(() => onCompleteRef.current(), 1200);

    return () => {
      window.clearTimeout(tPrep);
      window.clearTimeout(tFade);
      window.clearTimeout(tEnd);
    };
  }, [open]);

  const p = getPalette(theme);
  const radius = 48;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="module-transition-overlay"
          data-testid="module-transition-overlay"
          data-step={step}
          data-theme={theme}
          initial={{ opacity: 0 }}
          animate={{ opacity: step === "fade" ? 0 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          style={{ backgroundColor: p.backdrop }}
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={{
              opacity: step === "fade" ? 0 : 1,
              scale: step === "fade" ? 0.97 : 1,
              y: 0,
            }}
            transition={{ duration: 0.22 }}
            style={{
              backgroundColor: p.cardBg,
              borderColor: p.cardBorder,
              boxShadow: p.cardShadow,
            }}
            className="flex w-full max-w-md flex-col items-center rounded-2xl border px-7 py-9 text-center"
          >
            {/* Stage breadcrumb pills */}
            <div className="mb-5 flex items-center gap-2 text-[11px] font-bold">
              <span
                style={{
                  backgroundColor: p.verifiedPillBg,
                  borderColor: p.verifiedPillBorder,
                  color: p.verifiedPillText,
                }}
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5"
              >
                <Check className="h-3 w-3 stroke-[3]" />
                <span>Listening</span>
              </span>
              <span style={{ color: p.textMuted }}>→</span>
              <span
                style={{
                  backgroundColor: p.accentBadgeBg,
                  borderColor: p.accentBadgeBorder,
                  color: p.accentBadgeText,
                }}
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5"
              >
                <BookOpen className="h-3 w-3" />
                <span>Academic Reading</span>
              </span>
            </div>

            {/* 4 Orbiting Dots around Center Ring */}
            <div className="relative flex h-32 w-32 items-center justify-center">
              <div
                style={{ borderColor: p.trackRing }}
                className="pointer-events-none absolute h-[96px] w-[96px] rounded-full border"
              />
              <motion.div
                initial={{ rotate: 0 }}
                animate={{ rotate: 450 }}
                transition={{
                  duration: 1.2,
                  ease: [0.37, 0.06, 0.52, 0.98],
                }}
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                {ORBIT_ANGLES.map((deg, idx) => {
                  const rad = (deg * Math.PI) / 180;
                  const x = Math.cos(rad) * radius;
                  const y = Math.sin(rad) * radius;
                  return (
                    <span
                      key={deg}
                      style={{
                        transform: `translate(${x}px, ${y}px)`,
                        backgroundColor: p.pillColors[idx],
                        boxShadow: `0 0 12px ${p.pillColors[idx]}88`,
                      }}
                      className="absolute h-3 w-3 rounded-full"
                    />
                  );
                })}
              </motion.div>

              <AnimatePresence mode="wait">
                {step === "done" ? (
                  <motion.div
                    key="icon-listening"
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.75, opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    style={{
                      backgroundColor: p.verifiedBg,
                      boxShadow: `0 0 0 8px ${p.verifiedRing}`,
                    }}
                    className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full text-white"
                  >
                    <Headphones className="h-6 w-6" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="icon-reading"
                    initial={{ scale: 0.75, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 360, damping: 22 }}
                    style={{
                      backgroundColor: p.innerBg,
                      borderColor: p.innerBorder,
                      color: p.textPrimary,
                    }}
                    className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full border-2"
                  >
                    <BookOpen className="h-6 w-6" />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Transitioning Labels */}
            <div className="mt-4 min-h-[46px]">
              <AnimatePresence mode="wait">
                {step === "done" ? (
                  <motion.div
                    key="lbl-done"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.16 }}
                  >
                    <p
                      style={{ color: p.textPrimary }}
                      className="text-base font-extrabold tracking-tight"
                    >
                      {fromLabel}
                    </p>
                    <p
                      style={{ color: p.textMuted }}
                      className="mt-1 text-xs font-medium"
                    >
                      Javoblaringiz saqlandi
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key="lbl-prep"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18 }}
                  >
                    <p
                      style={{ color: p.textPrimary }}
                      className="text-base font-extrabold tracking-tight"
                    >
                      {toLabel}
                    </p>
                    <p
                      style={{ color: p.textMuted }}
                      className="mt-1 text-xs font-medium"
                    >
                      3 ta matn · 40 savol · 60:00 daqiqa
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Subtle smooth progress bar */}
            <div
              style={{ backgroundColor: p.innerBg, borderColor: p.innerBorder }}
              className="mt-5 h-1.5 w-full overflow-hidden rounded-full border"
            >
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1.12, ease: "easeInOut" }}
                style={{
                  transformOrigin: "left center",
                  backgroundColor: p.pillColors[0],
                }}
                className="h-full w-full rounded-full"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ============================================================================
// 3. FINAL BAND SCORE REVEAL MODAL (0.9s 4-node orbit merge -> Spring slide-up + X close)
// ============================================================================
interface BandRevealModalProps {
  open: boolean;
  theme: OrbitOverlayTheme;
  data: BandRevealData | null;
  shareUrl?: string;
  onClose: () => void;
}

export function BandRevealModal({
  open,
  theme,
  data,
  shareUrl,
  onClose,
}: BandRevealModalProps) {
  const [phase, setPhase] = useState<"orbit" | "merge" | "reveal">("orbit");
  const [copiedLink, setCopiedLink] = useState(false);

  const absoluteShareUrl = useMemo(
    () => buildAbsoluteTestUrl(shareUrl || ""),
    [shareUrl]
  );
  const telegramShareUrl = useMemo(
    () =>
      buildTelegramShareUrl(
        absoluteShareUrl,
        data?.testTitle || "IELTS Nova Test",
        data?.overallBand
      ),
    [absoluteShareUrl, data?.testTitle, data?.overallBand]
  );

  useEffect(() => {
    if (!open || !data) {
      setPhase("orbit");
      return;
    }
    setPhase("orbit");
    const tMerge = window.setTimeout(() => setPhase("merge"), 680);
    const tReveal = window.setTimeout(() => setPhase("reveal"), 920);
    return () => {
      window.clearTimeout(tMerge);
      window.clearTimeout(tReveal);
    };
  }, [open, data]);

  // Allow Escape key once revealed (or anytime) to close cleanly into normal review screen
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const p = getPalette(theme);
  const isFullMock =
    data?.listeningBand != null && data?.readingBand != null;

  const orbitNodes = useMemo(() => {
    if (isFullMock) {
      return ["L", "R", "80", "BAND"];
    }
    if (data?.singleSkill === "listening") {
      return ["L", "40", "CDI", "BAND"];
    }
    if (data?.singleSkill === "reading") {
      return ["R", "40", "CDI", "BAND"];
    }
    return ["L", "R", "CDI", "BAND"];
  }, [isFullMock, data?.singleSkill]);

  const radius = 58;
  const formattedBand =
    data && Number.isFinite(data.overallBand)
      ? data.overallBand.toFixed(1)
      : "0.0";

  return (
    <AnimatePresence>
      {open && data && (
        <motion.div
          key="band-reveal-modal"
          data-testid="band-reveal-modal"
          data-phase={phase}
          data-theme={theme}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          style={{ backgroundColor: p.backdrop }}
          className="fixed inset-0 z-[140] flex items-center justify-center p-4 backdrop-blur-md"
        >
          <AnimatePresence mode="wait">
            {phase !== "reveal" ? (
              <motion.div
                key="band-orbit-stage"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.84 }}
                transition={{ duration: 0.2 }}
                style={{
                  backgroundColor: p.cardBg,
                  borderColor: p.cardBorder,
                  boxShadow: p.cardShadow,
                }}
                className="flex w-full max-w-sm flex-col items-center rounded-2xl border px-7 py-10 text-center"
              >
                <div className="relative flex h-40 w-40 items-center justify-center">
                  <motion.div
                    animate={{
                      scale: phase === "merge" ? 0.5 : 1,
                      opacity: phase === "merge" ? 0 : 1,
                    }}
                    transition={{ duration: 0.22 }}
                    style={{ borderColor: p.trackRing }}
                    className="pointer-events-none absolute h-[116px] w-[116px] rounded-full border border-dashed"
                  />

                  <motion.div
                    initial={{ rotate: 0 }}
                    animate={{ rotate: phase === "orbit" ? 360 : 420 }}
                    transition={{
                      duration: phase === "orbit" ? 0.7 : 0.22,
                      ease: [0.4, 0.05, 0.55, 0.96],
                    }}
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  >
                    {ORBIT_ANGLES.map((deg, idx) => {
                      const rad = (deg * Math.PI) / 180;
                      const x = Math.cos(rad) * radius;
                      const y = Math.sin(rad) * radius;
                      return (
                        <motion.span
                          key={deg}
                          initial={{ x, y, scale: 0.65, opacity: 0 }}
                          animate={
                            phase === "orbit"
                              ? { x, y, scale: 1, opacity: 1 }
                              : { x: 0, y: 0, scale: 0.3, opacity: 0 }
                          }
                          transition={{
                            duration: 0.22,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          style={{
                            backgroundColor: p.pillColors[idx],
                            boxShadow: `0 4px 14px ${p.pillColors[idx]}55`,
                          }}
                          className="absolute flex h-9 min-w-[36px] items-center justify-center rounded-full px-2 font-mono text-[10px] font-black tracking-tight text-white"
                        >
                          {orbitNodes[idx]}
                        </motion.span>
                      );
                    })}
                  </motion.div>

                  {/* Center convergence core */}
                  <motion.div
                    animate={{
                      scale: phase === "merge" ? [1, 1.22, 0.96] : 1,
                    }}
                    transition={{ duration: 0.24 }}
                    style={{
                      backgroundColor: p.innerBg,
                      borderColor: p.innerBorder,
                      color: p.textPrimary,
                    }}
                    className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full border-2 shadow-sm"
                  >
                    <Sparkles className="h-6 w-6" style={{ color: p.pillColors[0] }} />
                  </motion.div>
                </div>

                <p
                  style={{ color: p.textPrimary }}
                  className="mt-3 text-base font-extrabold tracking-tight"
                >
                  Band natijangiz hisoblanmoqda...
                </p>
                <p style={{ color: p.textMuted }} className="mt-1 text-xs">
                  IELTS Nova · Rasmiy CDI baholash
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="band-reveal-card"
                initial={{ opacity: 0, y: 32, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 18, scale: 0.95 }}
                transition={{
                  type: "spring",
                  stiffness: 280,
                  damping: 22,
                  mass: 0.88,
                }}
                style={{
                  backgroundColor: p.cardBg,
                  borderColor: p.cardBorder,
                  boxShadow: p.cardShadow,
                }}
                className="relative w-full max-w-md overflow-hidden rounded-2xl border p-7 text-center"
              >
                {/* Top-right prominent X Close Button */}
                <button
                  type="button"
                  data-testid="band-reveal-close-btn"
                  aria-label="Yopish va natijalar tahliliga o'tish"
                  title="Yopish (Natijalar tahliliga o'tish)"
                  onClick={onClose}
                  style={{
                    backgroundColor: p.closeBtnBg,
                    borderColor: p.closeBtnBorder,
                    color: p.closeBtnText,
                  }}
                  className="absolute top-4 right-4 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition hover:scale-105 active:scale-95"
                >
                  <X className="h-[18px] w-[18px] stroke-[2.5]" />
                </button>

                {/* Top pill badge */}
                <div className="flex justify-center">
                  <span
                    style={{
                      backgroundColor: p.accentBadgeBg,
                      borderColor: p.accentBadgeBorder,
                      color: p.accentBadgeText,
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-extrabold tracking-widest uppercase"
                  >
                    <Award className="h-3.5 w-3.5" />
                    <span>
                      {isFullMock
                        ? "OVERALL IELTS BAND"
                        : data.singleSkill === "listening"
                          ? "LISTENING BAND SCORE"
                          : data.singleSkill === "reading"
                            ? "READING BAND SCORE"
                            : "IELTS BAND NATIJA"}
                    </span>
                  </span>
                </div>

                {data.testTitle && (
                  <p
                    style={{ color: p.textMuted }}
                    className="mt-2 truncate px-6 text-xs font-medium"
                  >
                    {data.testTitle}
                  </p>
                )}

                {/* Giant Overall Band Score (Spring Pop from bottom) */}
                <motion.div
                  initial={{ opacity: 0, y: 20, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    delay: 0.06,
                    type: "spring",
                    stiffness: 300,
                    damping: 20,
                  }}
                  className="my-5 flex flex-col items-center"
                >
                  <div
                    style={{
                      backgroundColor: p.innerBg,
                      borderColor: p.innerBorder,
                    }}
                    className="relative flex h-32 w-32 flex-col items-center justify-center rounded-full border-2 shadow-inner"
                  >
                    <span
                      style={{ color: p.textMuted }}
                      className="font-mono text-[10px] font-bold tracking-widest uppercase"
                    >
                      BAND
                    </span>
                    <span
                      data-testid="band-reveal-score"
                      style={{ color: p.textPrimary }}
                      className="font-mono text-5xl leading-none font-black tracking-tight tabular-nums"
                    >
                      {formattedBand}
                    </span>
                  </div>

                  <span
                    style={{
                      backgroundColor: p.verifiedPillBg,
                      borderColor: p.verifiedPillBorder,
                      color: p.verifiedPillText,
                    }}
                    className="mt-3 inline-flex items-center gap-1 rounded-full border px-3 py-0.5 text-xs font-bold"
                  >
                    {getBandDescriptor(data.overallBand)}
                  </span>
                </motion.div>

                {/* Sub-scores: Listening + Reading (Full Mock) OR Single Skill Summary */}
                {isFullMock ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div
                      style={{
                        backgroundColor: p.innerBg,
                        borderColor: p.innerBorder,
                      }}
                      className="rounded-xl border px-3.5 py-3 text-left"
                    >
                      <div className="flex items-center justify-between">
                        <span
                          style={{ color: p.textMuted }}
                          className="font-mono text-[10px] font-bold uppercase"
                        >
                          Listening
                        </span>
                        <Headphones
                          className="h-3.5 w-3.5"
                          style={{ color: p.pillColors[0] }}
                        />
                      </div>
                      <p
                        style={{ color: p.textPrimary }}
                        className="mt-1 font-mono text-2xl font-black tabular-nums"
                      >
                        {Number(data.listeningBand).toFixed(1)}
                      </p>
                      {data.listeningRaw != null && (
                        <p
                          style={{ color: p.textMuted }}
                          className="text-[11px] font-medium"
                        >
                          {data.listeningRaw} / 40 to&apos;g&apos;ri
                        </p>
                      )}
                    </div>

                    <div
                      style={{
                        backgroundColor: p.innerBg,
                        borderColor: p.innerBorder,
                      }}
                      className="rounded-xl border px-3.5 py-3 text-left"
                    >
                      <div className="flex items-center justify-between">
                        <span
                          style={{ color: p.textMuted }}
                          className="font-mono text-[10px] font-bold uppercase"
                        >
                          Reading
                        </span>
                        <BookOpen
                          className="h-3.5 w-3.5"
                          style={{ color: p.pillColors[1] }}
                        />
                      </div>
                      <p
                        style={{ color: p.textPrimary }}
                        className="mt-1 font-mono text-2xl font-black tabular-nums"
                      >
                        {Number(data.readingBand).toFixed(1)}
                      </p>
                      {data.readingRaw != null && (
                        <p
                          style={{ color: p.textMuted }}
                          className="text-[11px] font-medium"
                        >
                          {data.readingRaw} / 40 to&apos;g&apos;ri
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div
                      style={{
                        backgroundColor: p.innerBg,
                        borderColor: p.innerBorder,
                      }}
                      className="rounded-xl border px-3.5 py-2.5 text-center"
                    >
                      <p
                        style={{ color: p.textMuted }}
                        className="font-mono text-[10px] font-bold uppercase"
                      >
                        Bo&apos;lim
                      </p>
                      <p
                        style={{ color: p.textPrimary }}
                        className="mt-0.5 text-sm font-extrabold capitalize"
                      >
                        {data.singleSkill || "IELTS"}
                      </p>
                    </div>
                    <div
                      style={{
                        backgroundColor: p.innerBg,
                        borderColor: p.innerBorder,
                      }}
                      className="rounded-xl border px-3.5 py-2.5 text-center"
                    >
                      <p
                        style={{ color: p.textMuted }}
                        className="font-mono text-[10px] font-bold uppercase"
                      >
                        To&apos;g&apos;ri javoblar
                      </p>
                      <p
                        style={{ color: p.textPrimary }}
                        className="mt-0.5 font-mono text-sm font-extrabold tabular-nums"
                      >
                        {data.singleRaw ?? 0} / {data.singleTotal ?? 40}
                      </p>
                    </div>
                  </div>
                )}

                {/* Action Button to close cleanly into normal review screen */}
                <button
                  type="button"
                  onClick={onClose}
                  style={{
                    backgroundColor: p.ctaBg,
                    color: p.ctaText,
                  }}
                  className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition hover:opacity-90 active:scale-[0.99]"
                >
                  <span>Natijalar va javoblar tahlilini ko&apos;rish</span>
                </button>

                {/* Share Test Link & Result on Telegram */}
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="band-reveal-copy-link-btn"
                    onClick={async () => {
                      const ok = await copyTextSafely(absoluteShareUrl);
                      if (ok) {
                        setCopiedLink(true);
                        window.setTimeout(() => setCopiedLink(false), 2000);
                      }
                    }}
                    style={{
                      backgroundColor: p.innerBg,
                      borderColor: copiedLink ? "#10b981" : p.innerBorder,
                      color: copiedLink ? "#10b981" : p.textPrimary,
                    }}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition hover:opacity-90"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Nusxalandi ✓</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Linkni nusxalash</span>
                      </>
                    )}
                  </button>
                  <a
                    href={telegramShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="band-reveal-telegram-btn"
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#229ED9] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#1b8ec4]"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Telegramda jo&apos;natish</span>
                  </a>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
