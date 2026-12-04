"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  Clock,
  FileCheck2,
  Headphones,
  Moon,
  Play,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { DICT } from "@/lib/i18n";
import { actions, type ClientAuthUser, useAppState } from "@/lib/store";
import { OFFICIAL_TESTS } from "@/lib/tests-registry";
import { cn, roundBand } from "@/lib/utils";
import { AuthModal } from "./auth-modal";
import { BrandLogo } from "./brand";
import { DesignThemeControls } from "./design-theme-picker";
import {
  AnimatedNumber,
  AnimatedWords,
  ParallaxShowcase,
  PortalTransitionOverlay,
  SPRING_SNAPPY,
  SPRING_TACTILE,
  ScrollProgressBar,
  ScrollReveal,
  SpotlightSurface,
  TactileButton,
} from "./motion";
import { Badge, ProgressBar } from "./ui";

function listeningRawToBand(raw: number): number {
  if (raw >= 39) return 9.0;
  if (raw >= 37) return 8.5;
  if (raw >= 35) return 8.0;
  if (raw >= 32) return 7.5;
  if (raw >= 30) return 7.0;
  if (raw >= 26) return 6.5;
  if (raw >= 23) return 6.0;
  if (raw >= 18) return 5.5;
  if (raw >= 16) return 5.0;
  if (raw >= 13) return 4.5;
  if (raw >= 10) return 4.0;
  if (raw >= 6) return 3.5;
  if (raw >= 4) return 3.0;
  return 2.5;
}

function readingRawToBand(raw: number): number {
  if (raw >= 39) return 9.0;
  if (raw >= 37) return 8.5;
  if (raw >= 35) return 8.0;
  if (raw >= 33) return 7.5;
  if (raw >= 30) return 7.0;
  if (raw >= 27) return 6.5;
  if (raw >= 23) return 6.0;
  if (raw >= 19) return 5.5;
  if (raw >= 15) return 5.0;
  if (raw >= 13) return 4.5;
  if (raw >= 10) return 4.0;
  if (raw >= 8) return 3.5;
  if (raw >= 6) return 3.0;
  return 2.5;
}

function bandToCefr(band: number): string {
  if (band >= 8.5) return "C2 Proficient";
  if (band >= 7.0) return "C1 Advanced";
  if (band >= 5.5) return "B2 Upper-Intermediate";
  if (band >= 4.0) return "B1 Intermediate";
  return "A2 Elementary";
}

export function LandingPage() {
  const state = useAppState();
  const lang = state.lang;
  const t = DICT[lang].landing;
  const authT = DICT[lang].auth;
  const tc = DICT[lang].testCard;

  // Navbar floating scroll state
  const [scrolled, setScrolled] = useState(false);

  // Auth modal & verified session state
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"register" | "login">("register");
  const [authRequired, setAuthRequired] = useState(false);
  const [nextPath, setNextPath] = useState("/dashboard");
  const [sessionUser, setSessionUser] = useState<ClientAuthUser | null>(null);
  const [launchingPortal, setLaunchingPortal] = useState(false);

  // Band Calculator state
  const [listeningRaw, setListeningRaw] = useState(34);
  const [readingRaw, setReadingRaw] = useState(35);
  const [writingBand, setWritingBand] = useState(7.0);
  const [speakingBand, setSpeakingBand] = useState(7.5);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const req = params.get("auth");
    const nxt = params.get("next");
    if (nxt && nxt.startsWith("/")) {
      setNextPath(nxt);
    }
    if (req === "required") {
      setAuthRequired(true);
      setAuthOpen(true);
    }

    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { authenticated?: boolean; user?: ClientAuthUser | null }) => {
        if (d.authenticated && d.user && d.user.provider === "google") {
          setSessionUser(d.user);
          actions.setAuthUser(d.user);
        } else {
          setSessionUser(null);
          actions.clearAuthUser();
        }
      })
      .catch(() => {
        /* ignore */
      });
  }, []);

  const triggerStartAction = (target = "/dashboard") => {
    if (sessionUser && sessionUser.provider === "google") {
      setLaunchingPortal(true);
      setTimeout(() => {
        window.location.href = target;
      }, 680);
      return;
    }
    setNextPath(target);
    setAuthRequired(false);
    setAuthTab("register");
    setAuthOpen(true);
  };

  const handleCloseAuth = () => {
    setAuthOpen(false);
    if (authRequired && typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("auth");
      window.history.replaceState({}, "", url.pathname + url.search);
      setAuthRequired(false);
    }
  };

  const lBand = listeningRawToBand(listeningRaw);
  const rBand = readingRawToBand(readingRaw);
  const overallBand = roundBand(
    (lBand + rBand + writingBand + speakingBand) / 4
  );

  const navLinks = [
    { href: "#top", label: t.navHome },
    { href: "/writing", label: "CDI Writing ✦" },
    { href: "#features", label: t.navFeatures },
    { href: "#calculator", label: t.navCalculator },
    { href: "#pricing", label: t.navPricing },
  ];

  const heroModuleCards = [
    {
      id: "writing-card",
      badge: "YANGI · GEMINI AI",
      icon: Sparkles,
      title:
        lang === "uz"
          ? "CD-IELTS Writing Moduli"
          : lang === "ru"
            ? "CD-IELTS Writing Модуль"
            : "CD-IELTS Writing Suite",
      meta:
        lang === "uz"
          ? "Task 1 (Canvas) + Task 2 · 60 daqiqa · AI Tahlil"
          : lang === "ru"
            ? "Task 1 (Canvas) + Task 2 · 60 мин · AI Разбор"
            : "Task 1 (Canvas) + Task 2 · 60 min · AI Evaluation",
      target: "/writing",
    },
    {
      id: "listening-card",
      badge: "OFFICIAL · LISTENING",
      icon: Headphones,
      title:
        lang === "uz"
          ? "Full Listening Mock"
          : lang === "ru"
            ? "Full Listening Экзамен"
            : "Full Listening Paper",
      meta: `4 ${tc.parts} · 40 ${tc.questions} · 30+2 ${tc.minutes}`,
      target: "/test/l-v5-t1",
    },
    {
      id: "reading-card",
      badge: "OFFICIAL · READING",
      icon: BookOpen,
      title:
        lang === "uz"
          ? "Academic Reading Mock"
          : lang === "ru"
            ? "Academic Reading Экзамен"
            : "Academic Reading Paper",
      meta: `3 ${tc.passages} · 40 ${tc.questions} · 60 ${tc.minutes}`,
      target: "/test/r-v5-t1",
    },
    {
      id: "analytics-card",
      badge: "BAND 9.0 ENGINE",
      icon: FileCheck2,
      title:
        lang === "uz"
          ? "Tahlil va PDF Sertifikat"
          : lang === "ru"
            ? "Разбор и PDF Отчёт"
            : "Diagnostics & PDF Report",
      meta:
        lang === "uz"
          ? "Avtomatik Band hisoblash · 40 savol kaliti"
          : lang === "ru"
            ? "Мгновенный расчёт Band · Ключи к 40 вопросам"
            : "Instant Band conversion · 40-question review",
      target: "/dashboard/results",
    },
  ];

  const userInitials = sessionUser?.name
    ? sessionUser.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? "")
        .join("")
    : "G";

  return (
    <div
      id="top"
      className="nova-canvas min-h-screen bg-[var(--lt-shell)] text-[var(--lt-text)] selection:bg-[var(--lt-canvas)] dark:bg-[var(--dt-shell)] dark:text-[var(--dt-text)]"
    >
      {/* Top Scroll Progress Bar */}
      <ScrollProgressBar />

      {/* Portal Transition Overlay when entering Dashboard */}
      <PortalTransitionOverlay
        open={launchingPortal}
        userName={sessionUser?.name}
        userEmail={sessionUser?.email}
        userPicture={sessionUser?.picture}
        verifiedLabel={authT.portalVerified}
        launchingLabel={authT.portalLaunching}
      />

      {/* Candidate Registration & Login Modal */}
      <AuthModal
        open={authOpen}
        onClose={handleCloseAuth}
        requiredReason={authRequired}
        nextPath={nextPath}
        initialTab={authTab}
      />

      {/* ===================================================================
          MORPHING TOP -> FLOATING PILL NAVBAR
          =================================================================== */}
      <div className="sticky top-0 z-40 px-3 sm:px-6">
        <motion.header
          layout
          transition={SPRING_SNAPPY}
          className={cn(
            "mx-auto flex items-center justify-between gap-2.5 transition-[padding,margin,background-color,border-color,box-shadow] duration-300",
            scrolled
              ? "mt-3 max-w-5xl rounded-2xl border border-[var(--lt-border-card)] bg-[var(--lt-surface)]/92 px-3.5 py-2.5 shadow-xl shadow-zinc-950/5 backdrop-blur-md sm:px-5 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-canvas)]/92 dark:shadow-black/45"
              : "max-w-7xl border-b border-transparent py-4 sm:py-5"
          )}
        >
          <BrandLogo href="/" />

          {/* Center Navigation Links */}
          <nav className="hidden items-center gap-1 lg:flex">
            {navLinks.map((item) => (
              <motion.a
                key={item.href}
                href={item.href}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                transition={SPRING_TACTILE}
                className="rounded-lg px-3.5 py-1.5 text-sm font-medium text-[var(--lt-text-2)] transition-colors hover:bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)] hover:text-[var(--lt-text)] dark:text-[var(--dt-muted)] dark:hover:bg-zinc-900 dark:hover:text-white"
              >
                {item.label}
              </motion.a>
            ))}
          </nav>

          {/* Right Controls: Light/Dark + 10 Creative Design Themes + CTA */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <DesignThemeControls
              lightLabel="Yorug' rejim"
              darkLabel="Tungi rejim"
            />

            {sessionUser ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/dashboard"
                  title={`${sessionUser.name} (${sessionUser.email})`}
                  className="flex items-center gap-2 rounded-full border border-[var(--lt-border-card)] bg-[var(--lt-well)] px-2.5 py-1 transition-all hover:bg-[var(--lt-canvas)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:hover:border-zinc-400"
                >
                  {sessionUser.picture &&
                  !sessionUser.picture.includes("backgroundColor=059669") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={sessionUser.picture}
                      alt={sessionUser.name}
                      referrerPolicy="no-referrer"
                      className="h-6 w-6 rounded-full border border-[var(--lt-border-card)] object-cover dark:border-[var(--dt-border-card)]"
                    />
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-950 tabular-nums text-[10px] font-bold text-white dark:bg-[var(--dt-canvas)] dark:text-[var(--dt-text)]">
                      {userInitials}
                    </span>
                  )}
                  <span className="hidden max-w-[110px] truncate text-xs font-bold text-[var(--lt-text)] sm:inline dark:text-[var(--dt-text)]">
                    {sessionUser.name}
                  </span>
                  <span className="rounded-md bg-[var(--lt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] px-1.5 py-0.5 tabular-nums text-[9px] font-black uppercase tracking-wider text-white">
                    {(sessionUser.plan || "free").toUpperCase()}
                  </span>
                </Link>

                <Link
                  href="/dashboard"
                  prefetch={true}
                  data-testid="hero-nav-cta"
                  className="group inline-flex items-center gap-1.5 rounded-full bg-[var(--lt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] px-3.5 py-1.5 text-xs font-bold text-white shadow-md shadow-zinc-950/5 transition-colors hover:bg-[var(--lt-accent-hover)] dark:hover:bg-[var(--dt-accent-hover)] dark:bg-[var(--dt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] dark:hover:bg-[var(--dt-elevated)] cursor-pointer"
                >
                  <span>{t.openDashboard}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="hero-nav-login"
                  onClick={() => {
                    setNextPath("/dashboard");
                    setAuthTab("login");
                    setAuthOpen(true);
                  }}
                  className="inline-flex items-center rounded-full border border-[var(--lt-border-card)] bg-[var(--lt-surface)] px-3.5 py-2 text-xs font-bold text-[var(--lt-text-2)] transition-colors hover:border-zinc-400 hover:text-[var(--lt-text)] sm:px-4 sm:py-2.5 sm:text-sm dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text-2)] cursor-pointer"
                >
                  Kirish
                </button>
                <button
                  type="button"
                  data-testid="hero-nav-cta"
                  onClick={() => {
                    setNextPath("/dashboard");
                    setAuthTab("register");
                    setAuthOpen(true);
                  }}
                  className="group inline-flex items-center gap-2 rounded-full bg-[var(--lt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-zinc-950/5 transition-colors hover:bg-[var(--lt-accent-hover)] dark:hover:bg-[var(--dt-accent-hover)] sm:px-5 sm:py-2.5 sm:text-sm dark:bg-[var(--dt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] dark:hover:bg-[var(--dt-elevated)] cursor-pointer"
                >
                  <span>{t.startFree}</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </div>
            )}
          </div>
        </motion.header>
      </div>

      {/* ===================================================================
          EXECUTIVE HERO SECTION + COMPACT 3-CARD CDI ARCHITECTURE STRIP
          =================================================================== */}
      <section className="relative overflow-hidden pt-10 pb-20 sm:pt-16 sm:pb-24">
        {/* Architectural Grid + Subtle Emerald Radial Aura */}
        <div className="bg-hero-grid pointer-events-none absolute inset-0" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-[var(--lt-accent-tint-sm)] blur-3xl dark:bg-[var(--dt-well)]"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
          {/* Centered Hero Copy */}
          <div className="mx-auto max-w-3xl text-center">
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ ...SPRING_SNAPPY, delay: 0.04 }}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--lt-border-card)] bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)] px-3.5 py-1 tabular-nums text-[11px] font-bold uppercase tracking-widest text-[var(--lt-text)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-text)]"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--lt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--lt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)]" />
              </span>
              {t.heroEyebrow}
            </motion.div>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-[var(--lt-text)] sm:text-5xl lg:text-[62px] lg:leading-[1.08] dark:text-[var(--dt-text)]">
              <AnimatedWords text={t.heroTitle1} delay={0.08} />
              <span className="mt-1 block text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">
                <AnimatedWords text={t.heroTitleAccent} delay={0.22} />
              </span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING_SNAPPY, delay: 0.3 }}
              className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[var(--lt-text-2)] sm:text-lg dark:text-[var(--dt-muted)]"
            >
              {t.heroSubtitle}
            </motion.p>

            {/* Primary & Secondary Hero CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING_SNAPPY, delay: 0.38 }}
              className="mt-8 flex flex-wrap items-center justify-center gap-3.5"
            >
              <Link
                href="/dashboard"
                prefetch={true}
                data-testid="hero-main-cta"
                className="group inline-flex items-center gap-2.5 rounded-full bg-[var(--lt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] px-7 py-3.5 text-sm font-bold text-white shadow-xl shadow-zinc-950/5 transition-colors hover:bg-[var(--lt-accent-hover)] dark:hover:bg-[var(--dt-accent-hover)] sm:text-base dark:bg-[var(--dt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] dark:shadow-zinc-950/5 dark:hover:bg-[var(--dt-elevated)] cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                <span>{sessionUser ? t.openDashboard : t.startFree}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>

              <motion.a
                href="#calculator"
                whileHover={{ y: -2, scale: 1.015 }}
                whileTap={{ y: 1, scale: 0.97 }}
                transition={SPRING_TACTILE}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--lt-border-card)] bg-[var(--lt-surface)] px-6 py-3.5 text-sm font-semibold text-[var(--lt-text)] shadow-2xs transition-colors hover:border-zinc-400 hover:bg-[var(--lt-well)] sm:text-base dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-canvas)] dark:text-[var(--dt-text)] dark:hover:border-zinc-400"
              >
                <Calculator className="h-4 w-4 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]" />
                <span>{t.secondaryCta}</span>
              </motion.a>
            </motion.div>

            {/* Compact Metric Strip */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING_SNAPPY, delay: 0.44 }}
              className="mt-10 grid grid-cols-3 gap-4 rounded-2xl border border-[var(--lt-border-card)] bg-[var(--lt-surface)]/85 px-4 py-4 shadow-sm backdrop-blur-xs dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-canvas)]/85"
            >
              <div>
                <div className="tabular-nums text-xl font-extrabold text-[var(--lt-text)] sm:text-2xl dark:text-[var(--dt-text)]">
                  <AnimatedNumber value={OFFICIAL_TESTS.length} />
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-[var(--lt-muted)] sm:text-xs dark:text-[var(--dt-muted)]">
                  {t.statTestsLabel}
                </div>
              </div>
              <div className="border-x border-[var(--lt-border-card)] dark:border-[var(--dt-border-card)]">
                <div className="tabular-nums text-xl font-extrabold text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)] sm:text-2xl dark:text-[var(--dt-text)]">
                  <AnimatedNumber value={OFFICIAL_TESTS.length * 40} />
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-[var(--lt-muted)] sm:text-xs dark:text-[var(--dt-muted)]">
                  {t.statQuestionsLabel}
                </div>
              </div>
              <div>
                <div className="tabular-nums text-xl font-extrabold text-[var(--lt-text)] sm:text-2xl dark:text-[var(--dt-text)]">
                  9.0
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-[var(--lt-muted)] sm:text-xs dark:text-[var(--dt-muted)]">
                  {t.statScoringLabel}
                </div>
              </div>
            </motion.div>
          </div>

          {/* Executive 3-Card Interactive CDI Architecture Strip (Clean, Zero Passage Clutter) */}
          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
            {heroModuleCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <ScrollReveal
                  key={card.id}
                  delay={0.08 + idx * 0.07}
                  direction="up"
                >
                  <SpotlightSurface
                    hoverLift
                    className="group h-full rounded-2xl p-5"
                  >
                    <Link
                      href={card.target}
                      prefetch={true}
                      className="flex h-full w-full flex-col justify-between text-left cursor-pointer"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--lt-border-card)] bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)] text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)] transition-all duration-200 group-hover:scale-105 group-hover:bg-[var(--lt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] group-hover:text-white dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-text)]">
                            <Icon className="h-5 w-5" />
                          </span>
                          <Badge tone="emerald" mono>
                            {card.badge}
                          </Badge>
                        </div>

                        <h3 className="mt-4 text-base font-extrabold tracking-tight text-[var(--lt-text)] transition-colors group-hover:text-[var(--lt-text)] dark:text-[var(--dt-text)] dark:group-hover:text-white">
                          {card.title}
                        </h3>
                        <p className="mt-1.5 tabular-nums text-xs text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                          {card.meta}
                        </p>
                      </div>

                      <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">
                        <span>{sessionUser ? t.openDashboard : t.startFree}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                    </Link>
                  </SpotlightSurface>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===================================================================
          NUMBERED FEATURE SHOWCASES (01 & 02) WITH PARALLAX SCROLL
          =================================================================== */}
      <section
        id="features"
        className="space-y-24 border-t border-[var(--lt-border-card)] py-20 sm:space-y-32 sm:py-28 dark:border-[var(--dt-border-card)]"
      >
        {/* FEATURE 01: Full-Length CDI Mock Tests */}
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
          <ScrollReveal direction="left" className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-md border border-[var(--lt-border-card)] bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)] px-2.5 py-0.5 tabular-nums text-xs font-bold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
              {t.f1Tag}
            </div>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[var(--lt-text)] sm:text-4xl dark:text-[var(--dt-text)]">
              {t.f1Title}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[var(--lt-text-2)] sm:text-base dark:text-[var(--dt-muted)]">
              {t.f1Desc}
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
              {[t.f1Bullet1, t.f1Bullet2, t.f1Bullet3].map((b) => (
                <li key={b} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </ScrollReveal>

          <ScrollReveal direction="right" className="lg:col-span-7">
            <ParallaxShowcase offset={18}>
              <div className="rounded-2xl border border-[var(--lt-border-card)] bg-[var(--lt-surface)] p-5 shadow-xl shadow-zinc-950/5 sm:p-6 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-canvas)] dark:shadow-black/40">
                <div className="mb-4 flex items-center justify-between border-b border-[var(--lt-border-card)] pb-3 dark:border-[var(--dt-border-card)]">
                  <div>
                    <div className="text-sm font-extrabold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                      {DICT[lang].practice.title}
                    </div>
                    <div className="text-xs text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                      IELTS Nova Official CDI Suite
                    </div>
                  </div>
                  <Badge tone="emerald" mono>
                    {OFFICIAL_TESTS.length} PAPERS READY
                  </Badge>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {OFFICIAL_TESTS.filter((x) => x.skill !== "full")
                    .slice(0, 4)
                    .map((test) => {
                      const Icon =
                        test.skill === "listening" ? Headphones : BookOpen;
                      const skillLabel =
                        test.skill === "listening" ? "Listening" : "Reading";
                      return (
                        <SpotlightSurface
                          key={test.id}
                          hoverLift
                          className="group flex flex-col justify-between p-4"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <Badge tone="dark" mono>
                                {test.testNumber}
                              </Badge>
                              <Badge tone="emerald" mono>
                                {skillLabel}
                              </Badge>
                            </div>
                            <div className="mt-3 flex items-center gap-2.5">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--lt-border-card)] bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)] text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)] transition-colors group-hover:bg-[var(--lt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] group-hover:text-white dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-text)]">
                                <Icon className="h-4 w-4" />
                              </span>
                              <div className="text-sm font-bold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                                {test.testNumber} · {skillLabel}
                              </div>
                            </div>
                          <div className="mt-3 flex items-center gap-3 tabular-nums text-[11px] text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]" />
                              {test.durationMinutes} {tc.minutes}
                            </span>
                            <span>·</span>
                            <span>
                              {test.questionsCount} {tc.questions}
                            </span>
                          </div>
                        </div>

                        <Link
                          href={test.routePath}
                          prefetch={true}
                          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--lt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] px-3 py-2.5 text-xs font-bold text-white shadow-sm shadow-zinc-950/5 transition-colors hover:bg-[var(--lt-accent-hover)] dark:hover:bg-[var(--dt-accent-hover)] dark:bg-[var(--dt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] dark:hover:bg-[var(--dt-elevated)] cursor-pointer"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>{tc.startTest}</span>
                        </Link>
                      </SpotlightSurface>
                    );
                  })}
                </div>
              </div>
            </ParallaxShowcase>
          </ScrollReveal>
        </div>

        {/* FEATURE 02: 40-Question Mistake Analytics & PDF Reports */}
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
          <ScrollReveal direction="left" className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-md border border-[var(--lt-border-card)] bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)] px-2.5 py-0.5 tabular-nums text-xs font-bold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
              02
            </div>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[var(--lt-text)] sm:text-4xl dark:text-[var(--dt-text)]">
              {t.f3Title}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[var(--lt-text-2)] sm:text-base dark:text-[var(--dt-muted)]">
              {t.f3Desc}
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
              {[t.f3Bullet1, t.f3Bullet2, t.f3Bullet3].map((b) => (
                <li key={b} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </ScrollReveal>

          <ScrollReveal direction="right" className="space-y-4 lg:col-span-7">
            <ParallaxShowcase offset={18}>
              <div className="rounded-2xl border border-[var(--lt-border-card)] bg-[var(--lt-surface)] p-5 shadow-xl shadow-zinc-950/5 sm:p-6 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-canvas)] dark:shadow-black/40">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--lt-border-card)] pb-3 dark:border-[var(--dt-border-card)]">
                  <div className="flex items-center gap-2">
                    <Badge tone="dark" mono>
                      RAW 36 / 40
                    </Badge>
                    <Badge tone="emerald" mono>
                      BAND 8.0
                    </Badge>
                  </div>
                  <span className="inline-flex items-center gap-1.5 tabular-nums text-xs font-semibold text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">
                    <FileCheck2 className="h-4 w-4" />
                    PDF SCORE REPORT
                  </span>
                </div>

                <div className="mt-4 space-y-2.5">
                  {[
                    {
                      q: "Q17",
                      yours: "deadly disease",
                      key: "deadly disease",
                      ok: true,
                    },
                    {
                      q: "Q33",
                      yours: "position",
                      key: "weight and position",
                      ok: false,
                    },
                    {
                      q: "Q35",
                      yours: "three axes",
                      key: "three axes",
                      ok: true,
                    },
                  ].map((r) => (
                    <motion.div
                      key={r.q}
                      whileHover={{ x: 3 }}
                      transition={SPRING_TACTILE}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--lt-border-card)] bg-[var(--lt-well)] px-3.5 py-2.5 text-xs transition-colors hover:border-zinc-400 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)]"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={cn(
                            "rounded-md border px-2 py-0.5 tabular-nums font-bold",
                            r.ok
                              ? "border-[var(--lt-border-card)] bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)] text-[var(--lt-text)] dark:text-[var(--dt-text)]"
                              : "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400"
                          )}
                        >
                          {r.q}
                        </span>
                        <span className="tabular-nums text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
                          {r.yours}
                        </span>
                      </div>
                      {!r.ok ? (
                        <span className="tabular-nums font-semibold text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">
                          &rarr; {r.key}
                        </span>
                      ) : (
                        <Check className="h-4 w-4 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]" />
                      )}
                    </motion.div>
                  ))}
                </div>

                {/* Section Breakdown Bars */}
                <div className="mt-4 grid grid-cols-3 gap-3 pt-2">
                  {[
                    { label: "Passage 1", val: 12, max: 13 },
                    { label: "Passage 2", val: 12, max: 13 },
                    { label: "Passage 3", val: 12, max: 14 },
                  ].map((sec) => (
                    <div
                      key={sec.label}
                      className="rounded-xl border border-[var(--lt-border-card)] bg-[var(--lt-well)] p-3 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)]"
                    >
                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <span className="text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
                          {sec.label}
                        </span>
                        <span className="tabular-nums text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">
                          {sec.val}/{sec.max}
                        </span>
                      </div>
                      <ProgressBar
                        value={sec.val}
                        max={sec.max}
                        className="mt-2 h-1.5"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </ParallaxShowcase>
          </ScrollReveal>
        </div>
      </section>

      {/* ===================================================================
          INTERACTIVE OFFICIAL IELTS BAND SCORE CALCULATOR (#calculator)
          =================================================================== */}
      <section
        id="calculator"
        className="border-t border-[var(--lt-border-card)] bg-[var(--lt-surface)]/70 py-20 sm:py-28 dark:border-[var(--dt-border-card)] dark:bg-[#0D0D10]"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <ScrollReveal className="mx-auto max-w-2xl text-center">
            <div className="tabular-nums text-xs font-bold uppercase tracking-widest text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">
              {t.calcEyebrow}
            </div>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--lt-text)] sm:text-4xl dark:text-[var(--dt-text)]">
              {t.calcTitle}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--lt-text-2)] sm:text-base dark:text-[var(--dt-muted)]">
              {t.calcSubtitle}
            </p>
          </ScrollReveal>

          <ScrollReveal delay={0.08} className="mt-12">
            <div className="grid grid-cols-1 gap-6 rounded-2xl border border-[var(--lt-border-card)] bg-[var(--lt-surface)] p-6 shadow-xl shadow-zinc-950/5 sm:p-8 lg:grid-cols-12 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-canvas)]">
              {/* Sliders Column */}
              <div className="space-y-6 lg:col-span-7">
                {/* Listening Raw */}
                <div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                      {t.calcListeningRaw}
                    </span>
                    <span className="rounded-md bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)] px-2.5 py-0.5 tabular-nums text-xs font-bold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                      {listeningRaw} / 40 &rarr; Band {lBand.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    value={listeningRaw}
                    onChange={(e) => setListeningRaw(Number(e.target.value))}
                    className="nova-slider mt-3 w-full cursor-pointer"
                  />
                </div>

                {/* Reading Raw */}
                <div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                      {t.calcReadingRaw}
                    </span>
                    <span className="rounded-md bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)] px-2.5 py-0.5 tabular-nums text-xs font-bold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                      {readingRaw} / 40 &rarr; Band {rBand.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    value={readingRaw}
                    onChange={(e) => setReadingRaw(Number(e.target.value))}
                    className="nova-slider mt-3 w-full cursor-pointer"
                  />
                </div>

                {/* Writing Band */}
                <div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                      {t.calcWritingBand}
                    </span>
                    <span className="rounded-md bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)] px-2.5 py-0.5 tabular-nums text-xs font-bold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                      Band {writingBand.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={9}
                    step={0.5}
                    value={writingBand}
                    onChange={(e) => setWritingBand(Number(e.target.value))}
                    className="nova-slider mt-3 w-full cursor-pointer"
                  />
                </div>

                {/* Speaking Band */}
                <div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                      {t.calcSpeakingBand}
                    </span>
                    <span className="rounded-md bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)] px-2.5 py-0.5 tabular-nums text-xs font-bold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                      Band {speakingBand.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={9}
                    step={0.5}
                    value={speakingBand}
                    onChange={(e) => setSpeakingBand(Number(e.target.value))}
                    className="nova-slider mt-3 w-full cursor-pointer"
                  />
                </div>

                <p className="text-xs text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                  {t.calcRuleNote}
                </p>
              </div>

              {/* Overall Band Result Display (Emerald Executive Card in Light Mode, Deep Emerald-Obsidian in Dark Mode) */}
              <div className="flex flex-col items-center justify-between rounded-2xl border border-[var(--lt-border-card)] bg-gradient-to-br from-[#1D4ED8] via-[#262421] to-[#1A1917] p-7 text-center text-white shadow-xl shadow-zinc-950/5 lg:col-span-5 dark:border-[var(--dt-border-card)] dark:from-[var(--dt-shell)] dark:via-[#132247] dark:to-[#1E3A8A] dark:shadow-black/40">
                <div className="tabular-nums text-[11px] font-bold uppercase tracking-widest text-zinc-300 dark:text-[var(--dt-text)]">
                  {t.calcOverallLabel}
                </div>

                <div className="my-6 flex flex-col items-center">
                  <motion.div
                    key={overallBand}
                    initial={{ scale: 0.92, opacity: 0.7 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={SPRING_TACTILE}
                    className="tabular-nums text-7xl font-extrabold tracking-tight text-white"
                  >
                    <AnimatedNumber value={overallBand} decimals={1} />
                  </motion.div>
                  <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[var(--lt-surface)]/15 px-3.5 py-1 tabular-nums text-xs font-bold text-white dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-text-2)]">
                    <Award className="h-3.5 w-3.5" />
                    <span>
                      {t.calcCefrLabel}: {bandToCefr(overallBand)}
                    </span>
                  </div>
                </div>

                <div className="grid w-full grid-cols-4 gap-2 rounded-xl border border-white/20 bg-[var(--lt-surface)]/12 p-3 tabular-nums text-xs backdrop-blur-xs dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)]/5">
                  <div>
                    <div className="text-[10px] text-slate-400 dark:text-[var(--dt-muted)]">
                      L
                    </div>
                    <div className="font-bold text-white dark:text-[var(--dt-text)]">
                      {lBand.toFixed(1)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 dark:text-[var(--dt-muted)]">
                      R
                    </div>
                    <div className="font-bold text-white dark:text-[var(--dt-text)]">
                      {rBand.toFixed(1)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 dark:text-[var(--dt-muted)]">
                      W
                    </div>
                    <div className="font-bold text-white">
                      {writingBand.toFixed(1)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 dark:text-[var(--dt-muted)]">
                      S
                    </div>
                    <div className="font-bold text-white">
                      {speakingBand.toFixed(1)}
                    </div>
                  </div>
                </div>

                <Link
                  href="/dashboard"
                  prefetch={true}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--lt-surface)] px-4 py-3 text-sm font-bold text-[var(--lt-text)] shadow-md transition-colors hover:bg-[var(--lt-well)] dark:bg-[var(--dt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] dark:text-white dark:hover:bg-[var(--dt-elevated)] cursor-pointer"
                >
                  <span>{sessionUser ? t.openDashboard : t.startFree}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ===================================================================
          3-COLUMN PRICING SECTION (#pricing)
          =================================================================== */}
      <section
        id="pricing"
        className="border-t border-[var(--lt-border-card)] py-20 sm:py-28 dark:border-[var(--dt-border-card)]"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <ScrollReveal className="mx-auto max-w-2xl text-center">
            <div className="tabular-nums text-xs font-bold uppercase tracking-widest text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">
              {t.pricingEyebrow}
            </div>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--lt-text)] sm:text-4xl dark:text-[var(--dt-text)]">
              {t.pricingTitle}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--lt-text-2)] sm:text-base dark:text-[var(--dt-muted)]">
              {t.pricingSubtitle}
            </p>
          </ScrollReveal>

          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* FREE PLAN */}
            <ScrollReveal delay={0.04}>
              <SpotlightSurface
                hoverLift
                className="flex h-full flex-col justify-between rounded-2xl p-7"
              >
                <div>
                  <h3 className="text-xl font-extrabold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                    {t.planFreeName}
                  </h3>
                  <p className="mt-2 min-h-[40px] text-sm text-[var(--lt-text-2)] dark:text-[var(--dt-muted)]">
                    {t.planFreeDesc}
                  </p>

                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="tabular-nums text-4xl font-extrabold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                      $0
                    </span>
                    <span className="text-sm text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                      {t.perMonth}
                    </span>
                  </div>

                  <Link
                    href="/dashboard"
                    prefetch={true}
                    className="mt-6 inline-flex w-full items-center justify-center rounded-xl border border-[var(--lt-border-card)] bg-[var(--lt-well)] py-3 text-sm font-bold text-[var(--lt-text)] transition-colors hover:border-zinc-400 hover:bg-[var(--lt-canvas)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text)] dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    <span>{t.planFreeCta}</span>
                  </Link>

                  <div className="mt-7 border-t border-[var(--lt-border-card)] pt-6 dark:border-[var(--dt-border-card)]">
                    <div className="text-sm font-bold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                      {t.navFeatures}
                    </div>
                    <ul className="mt-4 space-y-3 text-sm text-[var(--lt-text-2)] dark:text-[var(--dt-muted)]">
                      {[t.planFreeF1, t.planFreeF2, t.planFreeF3].map((f) => (
                        <li key={f} className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </SpotlightSurface>
            </ScrollReveal>

            {/* PRO PLAN (Highlighted Center Card in Emerald Green) */}
            <ScrollReveal delay={0.1}>
              <motion.div
                whileHover={{ y: -6 }}
                transition={SPRING_SNAPPY}
                className="nova-spotlight relative flex h-full flex-col justify-between rounded-2xl border-2 border-[var(--lt-border-card)] bg-[var(--lt-surface)] p-7 shadow-xl shadow-zinc-950/5 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-canvas)] dark:shadow-zinc-950/5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xl font-extrabold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                      {t.planProName}
                    </h3>
                    <Badge tone="emerald" mono>
                      {t.popularBadge}
                    </Badge>
                  </div>
                  <p className="mt-2 min-h-[40px] text-sm text-[var(--lt-text-2)] dark:text-[var(--dt-muted)]">
                    {t.planProDesc}
                  </p>

                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="tabular-nums text-4xl font-extrabold text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">
                      $13.99
                    </span>
                    <span className="text-sm text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                      {t.perMonth}
                    </span>
                  </div>

                  <Link
                    href="/dashboard"
                    prefetch={true}
                    className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[var(--lt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] py-3 text-sm font-bold text-white shadow-md shadow-zinc-950/5 transition-colors hover:bg-[var(--lt-accent-hover)] dark:hover:bg-[var(--dt-accent-hover)] dark:bg-[var(--dt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] dark:hover:bg-[var(--dt-elevated)] cursor-pointer"
                  >
                    <span>{t.planProCta}</span>
                  </Link>

                  <div className="mt-7 border-t border-[var(--lt-border-card)] pt-6 dark:border-[var(--dt-border-card)]">
                    <div className="text-sm font-bold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                      {t.navFeatures}
                    </div>
                    <ul className="mt-4 space-y-3 text-sm text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
                      {[
                        t.planProF1,
                        t.planProF2,
                        t.planProF3,
                        t.planProF4,
                        t.planProF5,
                      ].map((f) => (
                        <li key={f} className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </motion.div>
            </ScrollReveal>

            {/* ELITE PLAN */}
            <ScrollReveal delay={0.16}>
              <SpotlightSurface
                hoverLift
                className="flex h-full flex-col justify-between rounded-2xl p-7"
              >
                <div>
                  <h3 className="text-xl font-extrabold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                    {t.planEliteName}
                  </h3>
                  <p className="mt-2 min-h-[40px] text-sm text-[var(--lt-text-2)] dark:text-[var(--dt-muted)]">
                    {t.planEliteDesc}
                  </p>

                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="tabular-nums text-4xl font-extrabold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                      $24.99
                    </span>
                    <span className="text-sm text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                      {t.perMonth}
                    </span>
                  </div>

                  <Link
                    href="/dashboard"
                    prefetch={true}
                    className="mt-6 inline-flex w-full items-center justify-center rounded-xl border border-[var(--lt-border-card)] bg-[var(--lt-well)] py-3 text-sm font-bold text-[var(--lt-text)] transition-colors hover:border-zinc-400 hover:bg-[var(--lt-canvas)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text)] dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    <span>{t.planEliteCta}</span>
                  </Link>

                  <div className="mt-7 border-t border-[var(--lt-border-card)] pt-6 dark:border-[var(--dt-border-card)]">
                    <div className="text-sm font-bold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                      {t.navFeatures}
                    </div>
                    <ul className="mt-4 space-y-3 text-sm text-[var(--lt-text-2)] dark:text-[var(--dt-muted)]">
                      {[
                        t.planEliteF1,
                        t.planEliteF2,
                        t.planEliteF3,
                        t.planEliteF4,
                        t.planEliteF5,
                      ].map((f) => (
                        <li key={f} className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </SpotlightSurface>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ===================================================================
          EXECUTIVE EMERALD BOTTOM CTA + FOOTER
          =================================================================== */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <ScrollReveal direction="scale">
            <div className="relative overflow-hidden rounded-3xl border border-[var(--lt-border-card)] bg-gradient-to-br from-[#1D4ED8] via-[#262421] to-[#1A1917] px-6 py-12 text-center text-white shadow-2xl shadow-zinc-950/5 sm:px-12 sm:py-16 dark:border-[var(--dt-border-card)] dark:from-[#121B17] dark:via-[#0E1412] dark:to-[#0A0E0C] dark:shadow-black/50">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 left-1/2 h-56 w-96 -translate-x-1/2 rounded-full bg-[var(--lt-surface)]/20 blur-3xl dark:bg-[var(--dt-well)]"
              />
              <div className="relative z-10 mx-auto max-w-2xl">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-[var(--lt-surface)]/15 px-3 py-1 tabular-nums text-[10px] font-bold uppercase tracking-widest text-white dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-text-2)]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  GOOGLE VERIFIED ACCESS
                </span>
                <h2 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-4xl">
                  {t.ctaBannerTitle}
                </h2>
                <p className="mt-3 text-sm text-zinc-300 sm:text-base dark:text-[var(--dt-muted)]">
                  {t.ctaBannerDesc}
                </p>
                <Link
                  href="/dashboard"
                  prefetch={true}
                  className="group mt-7 inline-flex items-center gap-2 rounded-full bg-[var(--lt-surface)] px-7 py-3.5 text-sm font-bold text-[var(--lt-text)] shadow-lg transition-colors hover:bg-[var(--lt-well)] dark:bg-[var(--dt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] dark:text-white dark:hover:bg-[var(--dt-elevated)] cursor-pointer"
                >
                  <span>{sessionUser ? t.openDashboard : t.startFree}</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <footer className="border-t border-[var(--lt-border-card)] py-10 dark:border-[var(--dt-border-card)]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-[var(--lt-muted)] sm:flex-row sm:px-6 dark:text-[var(--dt-muted)]">
          <div className="flex items-center gap-3">
            <BrandLogo href="/" />
            <span className="hidden sm:inline">· {t.footerTagline}</span>
          </div>
          <div className="tabular-nums text-[11px]">
            &copy; {new Date().getFullYear()} IELTS Nova. {t.footerRights}
          </div>
        </div>
      </footer>
    </div>
  );
}
