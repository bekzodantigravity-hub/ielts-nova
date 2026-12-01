"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { type ReactNode, useId } from "react";
import { cn } from "@/lib/utils";
import { AnimatedNumber, SPRING_SNAPPY, SpotlightSurface } from "./motion";

// Primary CTA: Royal Indigo / Deep Blue (#2563EB -> #1D4ED8)
export const btnPrimary =
  "btn-sheen relative z-20 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs shadow-blue-600/20 transition-all duration-150 hover:bg-blue-700 hover:shadow-sm hover:shadow-blue-600/25 disabled:pointer-events-none disabled:opacity-45 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer select-none";

// Alias kept for backwards compatibility — unified to Royal Blue
export const btnCrimson = btnPrimary;
export const btnContrast = btnPrimary;

// Secondary CTA: Clean Elevated White / Deep Slate Navy
export const btnOutline =
  "relative z-20 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-2xs transition-all duration-150 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-45 dark:border-white/10 dark:bg-[#151F32] dark:text-slate-200 dark:hover:border-white/20 dark:hover:bg-[#1E293B] dark:hover:text-white cursor-pointer select-none";

// Quiet Ghost Action
export const btnGhost =
  "relative z-20 inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-slate-100 cursor-pointer select-none";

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
      "border-slate-200/80 bg-slate-100/80 text-slate-600 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300",
    blue:
      "border-blue-200/80 bg-blue-50 text-blue-700 dark:border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-300",
    // Unified soft blue accent for legacy emerald callers
    emerald:
      "border-blue-200/80 bg-blue-50 text-blue-700 dark:border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-300",
    crimson:
      "border-blue-200/80 bg-blue-50 text-blue-700 dark:border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-300",
    dark:
      "border-slate-200/80 bg-slate-900 text-white dark:border-white/10 dark:bg-slate-800 dark:text-slate-100",
    danger:
      "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300",
    sky:
      "border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-500/25 dark:bg-sky-500/15 dark:text-sky-300",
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
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING_SNAPPY}
      className="mb-2 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
    >
      <div className="space-y-1.5">
        {eyebrow && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
            {eyebrow}
          </div>
        )}
        <h1 className="text-2xl font-bold tracking-[-0.025em] text-slate-900 sm:text-[28px] dark:text-slate-50">
          {title}
        </h1>
        {subtitle && (
          <p className="max-w-2xl text-[14.5px] leading-relaxed text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2.5">{actions}</div>}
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
        "relative h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800",
        className
      )}
    >
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ type: "spring", stiffness: 120, damping: 22 }}
        className="relative h-full overflow-hidden rounded-full bg-blue-600 dark:bg-blue-500"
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
    <Card hoverLift className="group p-6">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {label}
        </span>
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors duration-150",
            accent
              ? "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400"
              : "bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300"
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-3 text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">
        {typeof value === "number" ? <AnimatedNumber value={value} /> : value}
      </div>
      {hint && (
        <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{hint}</div>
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
    <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 dark:border-white/[0.08] dark:bg-[#111827]">
      {tabs.map((tab) => {
        const isActive = tab.id === active;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={cn(
              "relative inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 cursor-pointer",
              isActive
                ? "text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            )}
          >
            {isActive && (
              <motion.span
                layoutId={`tab-pill-${uid}`}
                transition={SPRING_SNAPPY}
                className="pointer-events-none absolute inset-0 rounded-lg bg-blue-600 shadow-xs shadow-blue-600/20 dark:bg-blue-600"
              />
            )}
            <span className="relative z-10">{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={cn(
                  "relative z-10 rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums",
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-slate-200/80 text-slate-600 dark:bg-white/[0.08] dark:text-slate-400"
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
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </h3>
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          {description}
        </p>
        {action && <div className="mt-5">{action}</div>}
      </Card>
    </motion.div>
  );
}
