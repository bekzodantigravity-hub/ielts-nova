"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Moon,
  Palette,
  RotateCcw,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  DESIGN_THEMES,
  type DesignThemeSpec,
  getDesignThemeSpec,
} from "@/lib/design-themes";
import { actions, type ThemeMode, useAppState } from "@/lib/store";
import { cn } from "@/lib/utils";

function ThemeMiniPreview({
  spec,
  mode,
  active,
}: {
  spec: DesignThemeSpec;
  mode: ThemeMode;
  active: boolean;
}) {
  const palette = mode === "dark" ? spec.preview : spec.lightPreview;
  const { shell, canvas, surface, border, accent, accentFg, text, glow } =
    palette;

  return (
    <div
      className="pointer-events-none relative h-[64px] w-full overflow-hidden rounded-lg border"
      style={{
        backgroundColor: shell,
        borderColor: active ? accent : border,
      }}
    >
      {/* Mini TopBar */}
      <div
        className="flex h-3 items-center justify-between border-b px-1.5"
        style={{ borderColor: border }}
      >
        <div className="flex items-center gap-1">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: "#2563EB" }}
          />
          <span
            className="h-1 w-6 rounded-full opacity-75"
            style={{ backgroundColor: text }}
          />
        </div>
        <div className="flex items-center gap-1">
          <span
            className="h-1.5 w-3 rounded-full"
            style={{ backgroundColor: accent }}
          />
          <span
            className="h-1.5 w-1.5 rounded-full opacity-55"
            style={{ backgroundColor: text }}
          />
        </div>
      </div>

      {/* Mini Workspace Body */}
      <div className="flex h-[51px] gap-1 p-1">
        {/* Mini Sidebar */}
        <div className="flex w-7 shrink-0 flex-col gap-1 pt-0.5">
          <span
            className="h-1.5 w-full rounded-xs"
            style={{ backgroundColor: accent, opacity: 0.9 }}
          />
          <span
            className="h-1 w-5 rounded-xs opacity-35"
            style={{ backgroundColor: text }}
          />
          <span
            className="h-1 w-6 rounded-xs opacity-25"
            style={{ backgroundColor: text }}
          />
          <span
            className="mt-auto h-2 w-full rounded-xs border"
            style={{ backgroundColor: surface, borderColor: border }}
          />
        </div>

        {/* Mini Rounded Canvas with Ambient Glow */}
        <div
          className="relative flex flex-1 flex-col justify-between overflow-hidden rounded-md border p-1.5"
          style={{
            backgroundColor: canvas,
            borderColor: border,
            backgroundImage: `radial-gradient(circle at 80% 0%, ${glow}, transparent 75%)`,
          }}
        >
          <div className="flex items-center justify-between gap-1">
            <span
              className="h-1.5 w-10 rounded-full opacity-85"
              style={{ backgroundColor: text }}
            />
            <span
              className="flex h-2.5 items-center rounded-xs px-1.5 text-[6px] font-bold"
              style={{ backgroundColor: accent, color: accentFg }}
            >
              CTA
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1">
            <div
              className="h-5 rounded-xs border p-1"
              style={{ backgroundColor: surface, borderColor: border }}
            >
              <div
                className="h-1 w-6 rounded-full opacity-60"
                style={{ backgroundColor: text }}
              />
              <div
                className="mt-1 h-1 w-8 rounded-full"
                style={{ backgroundColor: accent, opacity: 0.85 }}
              />
            </div>
            <div
              className="h-5 rounded-xs border p-1"
              style={{ backgroundColor: surface, borderColor: border }}
            >
              <div
                className="h-1 w-5 rounded-full opacity-60"
                style={{ backgroundColor: text }}
              />
              <div
                className="mt-1 h-1 w-7 rounded-full opacity-35"
                style={{ backgroundColor: text }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Active check chip */}
      {active && (
        <span
          className="absolute right-1.5 bottom-1.5 flex h-4 w-4 items-center justify-center rounded-full shadow-md"
          style={{ backgroundColor: accent, color: accentFg }}
        >
          <Check className="h-2.5 w-2.5 stroke-[3]" />
        </span>
      )}
    </div>
  );
}

export function DesignThemeControls({
  lightLabel,
  darkLabel,
}: {
  lightLabel: string;
  darkLabel: string;
}) {
  const state = useAppState();
  const [open, setOpen] = useState(false);
  const [studioMode, setStudioMode] = useState<ThemeMode>(state.theme);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const isCustom = state.designTheme !== "default";
  const activeSpec = getDesignThemeSpec(state.designTheme);
  const activeSwatch = activeSpec
    ? state.theme === "dark"
      ? activeSpec.preview.accent
      : activeSpec.lightPreview.accent
    : null;

  useEffect(() => {
    setStudioMode(state.theme);
  }, [state.theme, open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative flex items-center gap-1 sm:gap-1.5">
      {/* 1) Light / Dark Toggle — works in Standard mode AND switches active custom design between its own Light & Dark */}
      <button
        type="button"
        data-testid="theme-toggle"
        onClick={() => actions.toggleTheme()}
        title={
          activeSpec
            ? `${activeSpec.name}: ${state.theme === "dark" ? "Light rejimga o'tish" : "Dark rejimga o'tish"}`
            : state.theme === "dark"
              ? lightLabel
              : darkLabel
        }
        aria-label={state.theme === "dark" ? lightLabel : darkLabel}
        className="flex h-8 w-7 sm:w-8 items-center justify-center rounded-lg border border-[var(--lt-border-well)] bg-[var(--lt-surface)] text-[var(--lt-text-2)] shadow-2xs transition-colors hover:border-[var(--lt-accent)]/60 hover:text-[var(--lt-accent)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text-2)] dark:shadow-none dark:hover:border-[var(--dt-border-hover)] dark:hover:bg-[var(--dt-elevated)] dark:hover:text-[var(--dt-text)] cursor-pointer"
      >
        {state.theme === "dark" ? (
          <Sun className="h-3.5 w-3.5 sm:h-4 sm:w-4 pointer-events-none" />
        ) : (
          <Moon className="h-3.5 w-3.5 sm:h-4 sm:w-4 pointer-events-none" />
        )}
      </button>

      {/* 2) Dedicated Return-to-Standard-Mode Button (visible whenever any of the 10 custom designs is active) */}
      {isCustom && (
        <button
          type="button"
          data-testid="return-default-mode-btn"
          onClick={() => {
            actions.returnToDefaultMode("light");
            setOpen(false);
          }}
          title="Oddiy rejimga qaytish"
          aria-label="Oddiy rejimga qaytish"
          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[var(--lt-accent-border)] bg-[var(--lt-accent-tint)] px-1.5 text-xs font-semibold text-[var(--lt-accent-text)] transition-all hover:bg-[var(--lt-elevated)] sm:px-2.5 dark:border-amber-400/40 dark:bg-amber-400/14 dark:text-amber-300 dark:hover:border-amber-300/70 dark:hover:bg-amber-400/22 dark:hover:text-amber-100 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5 shrink-0 pointer-events-none" />
          <span className="pointer-events-none hidden md:inline">
            Oddiy rejim
          </span>
        </button>
      )}

      {/* 3) Separate 10 Creative Design Themes Button (Both Light & Dark editions!) */}
      <button
        type="button"
        data-testid="design-theme-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={
          activeSpec
            ? `Dizayn: ${activeSpec.name} (${state.theme === "dark" ? "Dark" : "Light"})`
            : "10 xil Light va Dark dizayn"
        }
        className={cn(
          "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border px-1.5 text-xs font-medium transition-all cursor-pointer sm:px-2.5",
          isCustom
            ? "border-[var(--lt-accent-border)] bg-[var(--lt-accent-tint)] text-[var(--lt-accent-soft-text)] hover:bg-[var(--lt-elevated)] dark:border-[var(--dt-accent-border)] dark:bg-[var(--dt-accent-tint)] dark:text-[var(--dt-accent-soft-text)] dark:hover:bg-[var(--dt-elevated)]"
            : "border-[var(--lt-border-well)] bg-[var(--lt-surface)] text-[var(--lt-text-2)] shadow-2xs hover:border-[var(--lt-accent)]/60 hover:text-[var(--lt-text)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text-2)] dark:shadow-none dark:hover:border-[var(--dt-border-hover)] dark:hover:bg-[var(--dt-elevated)] dark:hover:text-[var(--dt-text)]"
        )}
      >
        {activeSwatch ? (
          <span
            className="pointer-events-none h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-black/15 dark:ring-white/25"
            style={{ backgroundColor: activeSwatch }}
          />
        ) : (
          <Palette className="h-3.5 w-3.5 shrink-0 pointer-events-none opacity-85" />
        )}
        <span className="pointer-events-none hidden xl:inline max-w-[116px] truncate">
          {activeSpec ? activeSpec.name : "10 Dizayn"}
        </span>
      </button>

      {/* =====================================================================
          DESIGN THEME STUDIO POPOVER — 10 LIGHT + 10 DARK DESIGNS
          ===================================================================== */}
      <AnimatePresence>
        {open && (
          <>
            {/* Mobile backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 bg-black/55 backdrop-blur-xs sm:hidden"
            />

            <motion.div
              role="dialog"
              aria-label="10 xil Light va Dark dizayn studiyasi"
              data-testid="design-theme-panel"
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.97 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="fixed inset-x-3 top-14 z-50 flex max-h-[calc(100vh-76px)] flex-col overflow-hidden rounded-2xl border border-[var(--lt-border-card)] bg-[var(--lt-surface)] text-[var(--lt-text)] shadow-2xl sm:absolute sm:inset-x-auto sm:top-10 sm:right-0 sm:w-[468px] sm:max-h-[min(80vh,660px)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text)]"
            >
              {/* Panel Header */}
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--lt-border-card)] bg-[var(--lt-well)] px-4 py-3 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-well)]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 shrink-0 text-[var(--lt-accent)] dark:text-[var(--dt-accent-text)]" />
                    <h3 className="truncate text-sm font-semibold tracking-tight">
                      Dizayn Studiyasi
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--lt-border-well)] bg-[var(--lt-canvas)] px-2 py-0.5 text-[10px] font-semibold text-[var(--lt-text-2)] dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-muted)]">
                      10 Light · 10 Dark
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                    Har bir dizaynning o&apos;z Light va Dark ko&apos;rinishi mavjud
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Yopish"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--lt-muted)] transition-colors hover:bg-[var(--lt-shell)] hover:text-[var(--lt-text)] dark:text-[var(--dt-muted)] dark:hover:bg-[var(--dt-elevated)] dark:hover:text-[var(--dt-text)] cursor-pointer"
                >
                  <X className="h-4 w-4 pointer-events-none" />
                </button>
              </div>

              {/* Mode Switcher Bar: Light (10) | Dark (10) + Return to Standard Mode */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--lt-border-card)] bg-[var(--lt-canvas)]/70 px-4 py-2.5 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-elevated)]/50">
                <div className="inline-flex rounded-xl border border-[var(--lt-border-well)] bg-[var(--lt-surface)] p-0.5 dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)]">
                  <button
                    type="button"
                    data-testid="studio-mode-light"
                    onClick={() => {
                      setStudioMode("light");
                      if (isCustom) actions.setTheme("light");
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                      studioMode === "light"
                        ? "bg-[var(--lt-accent)] text-[var(--lt-accent-fg)] dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)]"
                        : "text-[var(--lt-text-2)] hover:text-[var(--lt-text)] dark:text-[var(--dt-muted)] dark:hover:text-[var(--dt-text)]"
                    )}
                  >
                    <Sun className="h-3.5 w-3.5 pointer-events-none" />
                    <span className="pointer-events-none">Light (10)</span>
                  </button>
                  <button
                    type="button"
                    data-testid="studio-mode-dark"
                    onClick={() => {
                      setStudioMode("dark");
                      if (isCustom) actions.setTheme("dark");
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                      studioMode === "dark"
                        ? "bg-[var(--lt-accent)] text-[var(--lt-accent-fg)] dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)]"
                        : "text-[var(--lt-text-2)] hover:text-[var(--lt-text)] dark:text-[var(--dt-muted)] dark:hover:text-[var(--dt-text)]"
                    )}
                  >
                    <Moon className="h-3.5 w-3.5 pointer-events-none" />
                    <span className="pointer-events-none">Dark (10)</span>
                  </button>
                </div>

                {isCustom && (
                  <button
                    type="button"
                    data-testid="picker-return-default-btn"
                    onClick={() => {
                      actions.returnToDefaultMode(state.theme);
                      setOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--lt-border-well)] bg-[var(--lt-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--lt-text)] shadow-2xs transition-colors hover:border-[var(--lt-accent)] hover:text-[var(--lt-accent)] dark:border-amber-400/45 dark:bg-amber-400/15 dark:text-amber-200 dark:hover:bg-amber-400/25 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5 pointer-events-none" />
                    <span className="pointer-events-none">
                      Oddiy rejimga qaytish
                    </span>
                  </button>
                )}
              </div>

              {/* 10 Creative Themes 2-Column Gallery (Reflects studioMode Light OR Dark!) */}
              <div className="min-h-0 flex-1 overflow-y-auto p-3">
                <div className="grid grid-cols-2 gap-2.5">
                  {DESIGN_THEMES.map((spec, idx) => {
                    const active =
                      state.designTheme === spec.id &&
                      state.theme === studioMode;
                    const pal =
                      studioMode === "dark" ? spec.preview : spec.lightPreview;
                    return (
                      <button
                        key={spec.id}
                        type="button"
                        data-testid={`design-theme-card-${spec.id}`}
                        onClick={() => {
                          actions.setDesignTheme(spec.id, studioMode);
                          setOpen(false);
                        }}
                        className={cn(
                          "group flex flex-col rounded-xl border p-2 text-left transition-all duration-150 cursor-pointer",
                          active
                            ? "border-[var(--lt-accent)] bg-[var(--lt-elevated)]/65 ring-1 ring-[var(--lt-accent)]/40 dark:border-[var(--dt-accent)] dark:bg-[var(--dt-elevated)] dark:ring-[var(--dt-accent)]/40"
                            : "border-[var(--lt-border-card)] bg-[var(--lt-well)]/80 hover:border-[var(--lt-accent)]/50 hover:bg-[var(--lt-canvas)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-well)]/80 dark:hover:border-[var(--dt-border-hover)] dark:hover:bg-[var(--dt-surface-hover)]"
                        )}
                      >
                        <ThemeMiniPreview
                          spec={spec}
                          mode={studioMode}
                          active={active}
                        />

                        <div className="pointer-events-none mt-2 flex items-center justify-between gap-1 px-0.5">
                          <span className="truncate text-[11.5px] font-semibold text-[var(--lt-text)] sm:text-xs dark:text-[var(--dt-text)]">
                            {idx + 1}. {spec.name}
                          </span>
                          <span
                            className={cn(
                              "hidden shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide sm:inline-block",
                              spec.id === "monochrome-noir"
                                ? "bg-[#18181B]/12 text-[#18181B] dark:bg-white/15 dark:text-[#FAFAFA]"
                                : "border border-black/10 bg-[var(--lt-canvas)] text-[var(--lt-text-2)] dark:border-transparent"
                            )}
                            style={
                              spec.id === "monochrome-noir"
                                ? undefined
                                : state.theme === "dark"
                                  ? {
                                      backgroundColor: `${spec.preview.accent}24`,
                                      color: spec.preview.accent,
                                    }
                                  : {
                                      backgroundColor: `${pal.accent}18`,
                                      color: pal.accent,
                                    }
                            }
                          >
                            {spec.badge}
                          </span>
                        </div>
                        <p className="pointer-events-none mt-0.5 line-clamp-1 px-0.5 text-[10.5px] text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                          {studioMode === "dark"
                            ? spec.tagline
                            : spec.lightTagline}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Footer Status */}
              <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--lt-border-card)] bg-[var(--lt-well)]/70 px-4 py-2 text-[11px] text-[var(--lt-muted)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-muted)]">
                <span>
                  {activeSpec
                    ? `Faol: ${activeSpec.name} (${state.theme === "dark" ? "Dark" : "Light"})`
                    : `Oddiy rejim (${state.theme === "dark" ? "Dark" : "Light"})`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    actions.returnToDefaultMode("light");
                    setOpen(false);
                  }}
                  className="font-semibold text-[var(--lt-accent)] hover:underline dark:text-[var(--dt-accent-text)] cursor-pointer"
                >
                  Oddiy Light
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Full-width 10-Theme Studio grid used inside /dashboard/settings (10 Light + 10 Dark!) */
export function DesignThemeStudioGrid() {
  const state = useAppState();
  const [studioMode, setStudioMode] = useState<ThemeMode>(state.theme);
  const isCustom = state.designTheme !== "default";
  const activeSpec = getDesignThemeSpec(state.designTheme);

  useEffect(() => {
    setStudioMode(state.theme);
  }, [state.theme]);

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
            <Palette className="h-3.5 w-3.5 text-[var(--lt-accent)] dark:text-[var(--dt-accent-text)]" />
            <span>10 xil dizayn studiyasi (Light va Dark)</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--lt-border-card)] bg-[var(--lt-canvas)] px-2 py-0.5 text-[10px] font-semibold text-[var(--lt-muted)] dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-muted)]">
              20 ko&apos;rinish
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
            Har bir dizaynni ham Light, ham Dark rejimda ishlatishingiz mumkin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[var(--lt-border-well)] bg-[var(--lt-well)] p-0.5 dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)]">
            <button
              type="button"
              data-testid="settings-studio-light"
              onClick={() => {
                setStudioMode("light");
                actions.setTheme("light");
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                studioMode === "light"
                  ? "bg-[var(--lt-accent)] text-[var(--lt-accent-fg)] dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)]"
                  : "text-[var(--lt-text-2)] dark:text-[var(--dt-muted)]"
              )}
            >
              <Sun className="h-3.5 w-3.5 pointer-events-none" />
              <span className="pointer-events-none">Light (10)</span>
            </button>
            <button
              type="button"
              data-testid="settings-studio-dark"
              onClick={() => {
                setStudioMode("dark");
                actions.setTheme("dark");
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                studioMode === "dark"
                  ? "bg-[var(--lt-accent)] text-[var(--lt-accent-fg)] dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)]"
                  : "text-[var(--lt-text-2)] dark:text-[var(--dt-muted)]"
              )}
            >
              <Moon className="h-3.5 w-3.5 pointer-events-none" />
              <span className="pointer-events-none">Dark (10)</span>
            </button>
          </div>

          {isCustom && (
            <button
              type="button"
              data-testid="settings-return-default-btn"
              onClick={() => actions.returnToDefaultMode("light")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--lt-accent)] px-3.5 py-2 text-xs font-semibold text-[var(--lt-accent-fg)] shadow-xs transition-colors hover:bg-[var(--lt-accent-hover)] dark:bg-amber-500 dark:text-[#181208] dark:hover:bg-amber-400 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 pointer-events-none" />
              <span className="pointer-events-none">
                Oddiy rejimga qaytish
              </span>
            </button>
          )}
        </div>
      </div>

      {isCustom && activeSpec && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--lt-accent-border)] bg-[var(--lt-accent-tint-sm)] px-3.5 py-2.5 text-xs text-[var(--lt-text-2)] dark:border-[var(--dt-accent-border)] dark:bg-[var(--dt-accent-tint-sm)] dark:text-[var(--dt-text-2)]">
          <span>
            Faol dizayn:{" "}
            <strong className="text-[var(--lt-text)] dark:text-[var(--dt-text)]">
              {activeSpec.name} ({state.theme === "dark" ? "Dark" : "Light"})
            </strong>
            . Light va Dark tugmalari orqali shu dizaynning ikkala ko&apos;rinishiga o&apos;tishingiz mumkin.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {DESIGN_THEMES.map((spec, idx) => {
          const active =
            state.designTheme === spec.id && state.theme === studioMode;
          return (
            <button
              key={spec.id}
              type="button"
              data-testid={`settings-theme-${spec.id}`}
              onClick={() => actions.setDesignTheme(spec.id, studioMode)}
              className={cn(
                "flex flex-col rounded-xl border p-2.5 text-left transition-all duration-150 cursor-pointer",
                active
                  ? "border-[var(--lt-accent)] bg-[var(--lt-elevated)]/65 ring-1 ring-[var(--lt-accent)]/40 dark:border-[var(--dt-accent)] dark:bg-[var(--dt-elevated)] dark:ring-[var(--dt-accent)]/40"
                  : "border-[var(--lt-border-card)] bg-[var(--lt-surface)] hover:border-[var(--lt-accent)]/50 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-well)] dark:hover:border-[var(--dt-border-hover)] dark:hover:bg-[var(--dt-surface-hover)]"
              )}
            >
              <ThemeMiniPreview
                spec={spec}
                mode={studioMode}
                active={active}
              />
              <div className="pointer-events-none mt-2 flex items-center justify-between gap-1">
                <span className="truncate text-xs font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                  {idx + 1}. {spec.name}
                </span>
              </div>
              <p className="pointer-events-none mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                {studioMode === "dark" ? spec.tagline : spec.lightTagline}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
