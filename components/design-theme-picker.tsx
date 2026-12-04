"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Lock,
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
import { actions, useAppState } from "@/lib/store";
import { cn } from "@/lib/utils";

function ThemeMiniPreview({
  spec,
  active,
}: {
  spec: DesignThemeSpec;
  active: boolean;
}) {
  const { shell, canvas, surface, border, accent, accentFg, text, glow } =
    spec.preview;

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
            style={{ backgroundColor: "#E11D48" }}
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
  const containerRef = useRef<HTMLDivElement | null>(null);

  const isCustom = state.designTheme !== "default";
  const activeSpec = getDesignThemeSpec(state.designTheme);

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
    <div ref={containerRef} className="relative flex items-center gap-1.5">
      {/* 1) Standard Light/Dark Toggle (ONLY active in default mode)
             OR Dedicated Return-to-Main-Light Button (when in any of the 10 Dark Designs) */}
      {!isCustom ? (
        <button
          type="button"
          data-testid="theme-toggle"
          onClick={() => actions.toggleTheme()}
          title={state.theme === "dark" ? lightLabel : darkLabel}
          aria-label={state.theme === "dark" ? lightLabel : darkLabel}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CFC3A9] bg-[#F8F4EA] text-[#4A4235] shadow-2xs transition-colors hover:border-[#B45309]/50 hover:text-[#B45309] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text-2)] dark:shadow-none dark:hover:border-[var(--dt-border-hover)] dark:hover:bg-[var(--dt-elevated)] dark:hover:text-[var(--dt-text)] cursor-pointer"
        >
          {state.theme === "dark" ? (
            <Sun className="h-4 w-4 pointer-events-none" />
          ) : (
            <Moon className="h-4 w-4 pointer-events-none" />
          )}
        </button>
      ) : (
        <button
          type="button"
          data-testid="return-main-light-btn"
          onClick={() => {
            actions.returnToMainLight();
            setOpen(false);
          }}
          title="Asosiy Light rejimga qaytish"
          aria-label="Asosiy Light rejimga qaytish"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/14 px-2 text-xs font-semibold text-amber-300 transition-all hover:border-amber-300/70 hover:bg-amber-400/22 hover:text-amber-100 sm:px-2.5 cursor-pointer"
        >
          <Sun className="h-3.5 w-3.5 shrink-0 pointer-events-none" />
          <span className="pointer-events-none hidden sm:inline">
            Asosiy Light
          </span>
        </button>
      )}

      {/* 2) Separate 10 Creative Design Themes Button (Right next to Light/Dark!) */}
      <button
        type="button"
        data-testid="design-theme-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={
          activeSpec
            ? `Dizayn: ${activeSpec.name} (10 xil dizayn)`
            : "10 xil maxsus Dark dizayn"
        }
        className={cn(
          "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition-all cursor-pointer sm:px-2.5",
          isCustom
            ? "border-[var(--dt-accent-border)] bg-[var(--dt-accent-tint)] text-[var(--dt-accent-soft-text)] hover:bg-[var(--dt-elevated)]"
            : "border-[#CFC3A9] bg-[#F8F4EA] text-[#4A4235] shadow-2xs hover:border-[#B45309]/50 hover:text-[#1E1A14] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text-2)] dark:shadow-none dark:hover:border-[var(--dt-border-hover)] dark:hover:bg-[var(--dt-elevated)] dark:hover:text-[var(--dt-text)]"
        )}
      >
        {activeSpec ? (
          <span
            className="pointer-events-none h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white/25"
            style={{ backgroundColor: activeSpec.preview.accent }}
          />
        ) : (
          <Palette className="h-3.5 w-3.5 shrink-0 pointer-events-none opacity-85" />
        )}
        <span className="pointer-events-none hidden xl:inline max-w-[116px] truncate">
          {activeSpec ? activeSpec.name : "10 Dizayn"}
        </span>
      </button>

      {/* =====================================================================
          DESIGN THEME STUDIO POPOVER (Desktop anchored / Mobile sheet)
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
              aria-label="10 xil dizayn studiyasi"
              data-testid="design-theme-panel"
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.97 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="fixed inset-x-3 top-14 z-50 flex max-h-[calc(100vh-76px)] flex-col overflow-hidden rounded-2xl border border-[#DCD2BC] bg-[#F8F4EA] text-[#1E1A14] shadow-2xl sm:absolute sm:inset-x-auto sm:top-10 sm:right-0 sm:w-[460px] sm:max-h-[min(78vh,640px)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text)]"
            >
              {/* Panel Header */}
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#DCD2BC] bg-[#F3EDE0] px-4 py-3 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-well)]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 shrink-0 text-[#B45309] dark:text-[var(--dt-accent-text)]" />
                    <h3 className="truncate text-sm font-semibold tracking-tight">
                      Dizayn Studiyasi
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#CFC3A9] bg-[#EFE8D8] px-2 py-0.5 text-[10px] font-semibold text-[#4A4235] dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-muted)]">
                      <Moon className="h-2.5 w-2.5" />
                      Faqat Dark
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#786D5B] dark:text-[var(--dt-muted)]">
                    10 ta mualliflik tungi dizayn · Light/Dark tugmasi ularda qulflanadi
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Yopish"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#786D5B] transition-colors hover:bg-[#E6DEC8] hover:text-[#1E1A14] dark:text-[var(--dt-muted)] dark:hover:bg-[var(--dt-elevated)] dark:hover:text-[var(--dt-text)] cursor-pointer"
                >
                  <X className="h-4 w-4 pointer-events-none" />
                </button>
              </div>

              {/* Dedicated Return-to-Main-Light Bar (when any custom theme is active) */}
              {isCustom && (
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--dt-border-card)] bg-[var(--dt-elevated)]/65 px-4 py-2.5">
                  <button
                    type="button"
                    data-testid="picker-return-light-btn"
                    onClick={() => {
                      actions.returnToMainLight();
                      setOpen(false);
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-[#181208] shadow-xs transition-colors hover:bg-amber-400 cursor-pointer"
                  >
                    <Sun className="h-3.5 w-3.5 pointer-events-none" />
                    <span className="pointer-events-none">
                      Asosiy Light rejimga qaytish
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="picker-return-dark-btn"
                    onClick={() => {
                      actions.returnToDefaultDark();
                      setOpen(false);
                    }}
                    title="Standart Midnight Dark rejimga qaytish"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--dt-border-well)] bg-[var(--dt-surface)] px-2.5 py-2 text-[11px] font-medium text-[var(--dt-text-2)] transition-colors hover:border-[var(--dt-border-hover)] hover:text-[var(--dt-text)] cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3 pointer-events-none" />
                    <span className="pointer-events-none">Standart Dark</span>
                  </button>
                </div>
              )}

              {/* 10 Creative Themes 2-Column Gallery */}
              <div className="min-h-0 flex-1 overflow-y-auto p-3">
                <div className="grid grid-cols-2 gap-2.5">
                  {DESIGN_THEMES.map((spec, idx) => {
                    const active = state.designTheme === spec.id;
                    return (
                      <button
                        key={spec.id}
                        type="button"
                        data-testid={`design-theme-card-${spec.id}`}
                        onClick={() => {
                          actions.setDesignTheme(spec.id);
                          setOpen(false);
                        }}
                        className={cn(
                          "group flex flex-col rounded-xl border p-2 text-left transition-all duration-150 cursor-pointer",
                          active
                            ? "border-[var(--dt-accent)] bg-[var(--dt-elevated)] ring-1 ring-[var(--dt-accent)]/40"
                            : "border-[#DCD2BC] bg-[#F3EDE0]/80 hover:border-[#B45309]/50 hover:bg-[#EFE8D8] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-well)]/80 dark:hover:border-[var(--dt-border-hover)] dark:hover:bg-[var(--dt-surface-hover)]"
                        )}
                      >
                        <ThemeMiniPreview spec={spec} active={active} />

                        <div className="pointer-events-none mt-2 flex items-center justify-between gap-1 px-0.5">
                          <span className="truncate text-[11.5px] font-semibold text-[#1E1A14] sm:text-xs dark:text-[var(--dt-text)]">
                            {idx + 1}. {spec.name}
                          </span>
                          <span
                            className={cn(
                              "hidden shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide sm:inline-block",
                              spec.id === "monochrome-noir"
                                ? "bg-[#1E1A14]/12 text-[#1E1A14] dark:bg-white/15 dark:text-[#FAFAFA]"
                                : "border border-black/10 bg-[#EFE8D8] text-[#4A4235] dark:border-transparent"
                            )}
                            style={
                              spec.id === "monochrome-noir"
                                ? undefined
                                : isCustom || state.theme === "dark"
                                  ? {
                                      backgroundColor: `${spec.preview.accent}24`,
                                      color: spec.preview.accent,
                                    }
                                  : undefined
                            }
                          >
                            {spec.badge}
                          </span>
                        </div>
                        <p className="pointer-events-none mt-0.5 line-clamp-1 px-0.5 text-[10.5px] text-[#786D5B] dark:text-[var(--dt-muted)]">
                          {spec.tagline}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Footer hint */}
              <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#DCD2BC] bg-[#F3EDE0]/70 px-4 py-2 text-[11px] text-[#786D5B] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-3 w-3 opacity-80" />
                  10 dizayn faqat Dark rejimda ishlaydi
                </span>
                {activeSpec ? (
                  <span
                    className="font-semibold"
                    style={{ color: activeSpec.preview.accent }}
                  >
                    Faol: {activeSpec.name}
                  </span>
                ) : (
                  <span>Standart ({state.theme === "dark" ? "Dark" : "Light"})</span>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Full-width 10-Theme Studio grid used inside /dashboard/settings */
export function DesignThemeStudioGrid() {
  const state = useAppState();
  const isCustom = state.designTheme !== "default";
  const activeSpec = getDesignThemeSpec(state.designTheme);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4A4235] dark:text-[var(--dt-text-2)]">
            <Palette className="h-3.5 w-3.5 text-[#B45309] dark:text-[var(--dt-accent-text)]" />
            <span>10 xil maxsus Dark dizayn studiyasi</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#DCD2BC] bg-[#EFE8D8] px-2 py-0.5 text-[10px] font-semibold text-[#786D5B] dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-muted)]">
              <Moon className="h-2.5 w-2.5" />
              Faqat Dark rejim
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#786D5B] dark:text-[var(--dt-muted)]">
            Istalgan dizaynni tanlang — bu rejimlarda Light/Dark almashtirgich o&apos;chiriladi va faqat Dark ishlaydi.
          </p>
        </div>

        {isCustom && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="settings-return-light-btn"
              onClick={() => actions.returnToMainLight()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-[#181208] shadow-xs transition-colors hover:bg-amber-400 cursor-pointer"
            >
              <Sun className="h-3.5 w-3.5 pointer-events-none" />
              <span className="pointer-events-none">
                Asosiy Light rejimga qaytish
              </span>
            </button>
            <button
              type="button"
              onClick={() => actions.returnToDefaultDark()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--dt-border-card)] bg-[var(--dt-surface)] px-3 py-2 text-xs font-medium text-[var(--dt-text-2)] hover:border-[var(--dt-border-hover)] hover:text-[var(--dt-text)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 pointer-events-none" />
              <span className="pointer-events-none">Standart Dark</span>
            </button>
          </div>
        )}
      </div>

      {isCustom && activeSpec && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--dt-accent-border)] bg-[var(--dt-accent-tint-sm)] px-3.5 py-2.5 text-xs text-[var(--dt-text-2)]">
          <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--dt-accent-text)]" />
          <span>
            Hozir <strong className="text-[var(--dt-text)]">{activeSpec.name}</strong> maxsus Dark dizayni faol. Asosiy Light rejimga o&apos;tish uchun yuqoridagi{" "}
            <strong className="text-amber-300">&ldquo;Asosiy Light rejimga qaytish&rdquo;</strong> tugmasini bosing.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {DESIGN_THEMES.map((spec, idx) => {
          const active = state.designTheme === spec.id;
          return (
            <button
              key={spec.id}
              type="button"
              data-testid={`settings-theme-${spec.id}`}
              onClick={() => actions.setDesignTheme(spec.id)}
              className={cn(
                "flex flex-col rounded-xl border p-2.5 text-left transition-all duration-150 cursor-pointer",
                active
                  ? "border-[var(--dt-accent)] bg-[var(--dt-elevated)] ring-1 ring-[var(--dt-accent)]/40"
                  : "border-[#DCD2BC] bg-[#F8F4EA] hover:border-[#B45309]/50 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-well)] dark:hover:border-[var(--dt-border-hover)] dark:hover:bg-[var(--dt-surface-hover)]"
              )}
            >
              <ThemeMiniPreview spec={spec} active={active} />
              <div className="pointer-events-none mt-2 flex items-center justify-between gap-1">
                <span className="truncate text-xs font-semibold text-[#1E1A14] dark:text-[var(--dt-text)]">
                  {idx + 1}. {spec.name}
                </span>
              </div>
              <p className="pointer-events-none mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#786D5B] dark:text-[var(--dt-muted)]">
                {spec.tagline}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
