"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { type ReactNode, useId } from "react";
import { cn } from "@/lib/utils";
import { AnimatedNumber, SPRING_SNAPPY, SpotlightSurface } from "./motion";

// Primary CTA: Warm Amber/Ochre (Light) | Dynamic Designer Accent (Dark + 10 Themes)
export const btnPrimary =
  "btn-sheen nova-btn-primary relative z-20 inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--lt-accent)] px-4 py-2.5 text-sm font-semibold text-[var(--lt-accent-fg)] shadow-xs shadow-[#44341A]/15 transition-all duration-150 hover:bg-[var(--lt-accent-hover)] disabled:pointer-events-none disabled:opacity-45 dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] dark:hover:bg-[var(--dt-accent-hover)] cursor-pointer select-none";

// Soft Elevated Action Button (inside cards)
export const btnSoft =
  "relative z-20 inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--lt-border-well)] bg-[var(--lt-well)] px-4 py-2.5 text-sm font-medium text-[var(--lt-text)] transition-colors duration-150 hover:border-[var(--lt-accent)]/50 hover:bg-[var(--lt-elevated-soft)] hover:text-[var(--lt-accent-hover)] disabled:pointer-events-none disabled:opacity-45 dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-text)] dark:hover:border-[var(--dt-accent-hover)] dark:hover:bg-[var(--dt-elevated)] cursor-pointer select-none";

export const btnWhite = btnPrimary;
export const btnCrimson = btnPrimary;
export const btnContrast = btnPrimary;

// Secondary Outline CTA
export const btnOutline =
  "relative z-20 inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--lt-border-well)] bg-[var(--lt-surface)] px-4 py-2.5 text-sm font-medium text-[var(--lt-text-2)] shadow-2xs transition-colors duration-150 hover:border-[var(--lt-border-hover)] hover:bg-[var(--lt-well)] hover:text-[var(--lt-text)] disabled:pointer-events-none disabled:opacity-45 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text-2)] dark:hover:border-[var(--dt-border-hover)] dark:hover:bg-[var(--dt-elevated)] dark:hover:text-[var(--dt-text)] cursor-pointer select-none";

export const btnGhost =
  "relative z-20 inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[var(--lt-text-2)] transition-colors duration-150 hover:bg-[var(--lt-shell)]/70 hover:text-[var(--lt-text)] dark:text-[var(--dt-muted)] dark:hover:bg-[var(--dt-elevated)] dark:hover:text-[var(--dt-text)] cursor-pointer select-none";

export function Card({
  children,
  className,
  hoverLift = false,
}: {
  children: ReactNode;
  className?: string;
  hoverLift?: boolean;
}) {
  return (
    <SpotlightSurface hoverLift={hoverLift} className={className}>
      {children}
    </SpotlightSurface>
  );
}

export function Badge({
  children,
  tone = "neutral",
  mono = false,
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "blue" | "emerald" | "crimson" | "dark" | "danger" | "sky";
  mono?: boolean;
  className?: string;
}) {
  const tones = {
    neutral:
      "border-[var(--lt-border-card)] bg-[var(--lt-canvas)] text-[var(--lt-text-2)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-canvas)] dark:text-[var(--dt-text-2)]",
    blue:
      "border-[var(--lt-accent-border)] bg-[var(--lt-accent-tint-sm)] text-[var(--lt-accent-soft-text)] dark:border-[var(--dt-accent-border)] dark:bg-[var(--dt-accent-tint)] dark:text-[var(--dt-accent-soft-text)]",
    emerald:
      "border-emerald-700/20 bg-emerald-700/10 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300",
    crimson:
      "border-[var(--lt-accent-border)] bg-[var(--lt-accent-tint-sm)] text-[var(--lt-accent-soft-text)] dark:border-[var(--dt-accent-border)] dark:bg-[var(--dt-accent-tint)] dark:text-[var(--dt-accent-soft-text)]",
    dark:
      "border-[#29231B] bg-[#29231B] text-[var(--lt-accent-fg)] dark:border-[var(--dt-border-hover)] dark:bg-[var(--dt-elevated)] dark:text-[var(--dt-text)]",
    danger:
      "border-rose-700/25 bg-rose-700/10 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300",
    sky:
      "border-sky-700/20 bg-sky-700/10 text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-xs font-medium",
        mono && "tabular-nums",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING_SNAPPY}
      className="mb-2 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
    >
      <div className="space-y-1">
        {eyebrow && (
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-hover)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--lt-accent)] dark:bg-[var(--dt-accent-hover)]" />
            {eyebrow}
          </div>
        )}
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[var(--lt-text)] sm:text-[26px] dark:text-[var(--dt-text)]">
          {title}
        </h1>
        {subtitle && (
          <p className="max-w-3xl text-sm leading-relaxed text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </motion.div>
  );
}

export function ProgressBar({
  value,
  max = 100,
  className,
}: {
  value: number;
  max?: number;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 0));
  return (
    <div
      className={cn(
        "relative h-1.5 w-full overflow-hidden rounded-full bg-[var(--lt-border-card)] dark:bg-[var(--dt-border-shell)]",
        className
      )}
    >
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ type: "spring", stiffness: 120, damping: 22 }}
        className="relative h-full overflow-hidden rounded-full bg-[var(--lt-accent)] dark:bg-[var(--dt-accent-hover)]"
      />
    </div>
  );
}

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  accent = false,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  accent?: boolean;
}) {
  return (
    <Card hoverLift className="group p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
          {label}
        </span>
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-150",
            accent
              ? "bg-[var(--lt-accent-tint)] text-[var(--lt-accent-text)] dark:bg-[var(--dt-accent-tint)] dark:text-[var(--dt-accent-text)]"
              : "bg-[var(--lt-canvas)] text-[var(--lt-text-2)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-muted)]"
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-3 text-2xl font-semibold tracking-tight tabular-nums text-[var(--lt-text)] dark:text-[var(--dt-text)]">
        {typeof value === "number" ? <AnimatedNumber value={value} /> : value}
      </div>
      {hint && (
        <div className="mt-1.5 text-xs text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">{hint}</div>
      )}
    </Card>
  );
}

export function TabBar<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: T; label: string; count?: number }[];
  active: T;
  onChange: (id: T) => void;
}) {
  const uid = useId();
  return (
    <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[var(--lt-border-card)] bg-[var(--lt-surface)] p-1 shadow-2xs dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:shadow-none">
      {tabs.map((tab) => {
        const isActive = tab.id === active;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={cn(
              "relative inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150 cursor-pointer",
              isActive
                ? "text-[var(--lt-accent-fg)] dark:text-[var(--dt-accent-fg)]"
                : "text-[var(--lt-text-2)] hover:text-[var(--lt-text)] dark:text-[var(--dt-muted)] dark:hover:text-[var(--dt-text)]"
            )}
          >
            {isActive && (
              <motion.span
                layoutId={`tab-pill-${uid}`}
                transition={SPRING_SNAPPY}
                className="pointer-events-none absolute inset-0 rounded-lg bg-[var(--lt-accent)] dark:bg-[var(--dt-accent)]"
              />
            )}
            <span className="relative z-10">{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={cn(
                  "relative z-10 rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums",
                  isActive
                    ? "bg-white/20 text-[var(--lt-accent-fg)] dark:bg-black/15 dark:text-[var(--dt-accent-fg)]"
                    : "bg-[var(--lt-canvas)] text-[var(--lt-text-2)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-text-2)]"
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={SPRING_SNAPPY}
    >
      <Card className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--lt-accent-tint)] text-[var(--lt-accent-text)] dark:bg-[var(--dt-accent-tint)] dark:text-[var(--dt-accent-text)]">
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
          {title}
        </h3>
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
          {description}
        </p>
        {action && <div className="mt-5">{action}</div>}
      </Card>
    </motion.div>
  );
}
