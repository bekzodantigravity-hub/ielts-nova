"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { type ReactNode, useId } from "react";
import { cn } from "@/lib/utils";
import { AnimatedNumber, SPRING_SNAPPY, SpotlightSurface } from "./motion";

// Primary CTA: Royal Indigo / Sapphire (#1D4ED8 -> #1E40AF Light, #2563EB -> #3B82F6 Dark)
export const btnPrimary =
  "btn-sheen relative z-20 inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white shadow-xs shadow-blue-700/20 transition-all duration-150 hover:bg-[#1E40AF] disabled:pointer-events-none disabled:opacity-45 dark:bg-[#2563EB] dark:text-white dark:hover:bg-[#3B82F6] cursor-pointer select-none";

// Soft Elevated Action Button (inside cards)
export const btnSoft =
  "relative z-20 inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E6EE] bg-[#F7F8FA] px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors duration-150 hover:border-blue-200 hover:bg-blue-50/70 hover:text-blue-700 disabled:pointer-events-none disabled:opacity-45 dark:border-white/[0.08] dark:bg-white/[0.05] dark:text-slate-100 dark:hover:border-white/[0.16] dark:hover:bg-white/[0.1] cursor-pointer select-none";

export const btnWhite = btnPrimary;
export const btnCrimson = btnPrimary;
export const btnContrast = btnPrimary;

// Secondary Outline CTA
export const btnOutline =
  "relative z-20 inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E6EE] bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-2xs transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950 disabled:pointer-events-none disabled:opacity-45 dark:border-white/[0.08] dark:bg-[#161922] dark:text-slate-200 dark:hover:border-white/[0.16] dark:hover:bg-[#1D212E] dark:hover:text-white cursor-pointer select-none";

export const btnGhost =
  "relative z-20 inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white cursor-pointer select-none";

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
      "border-[#E2E6EE] bg-slate-100/90 text-slate-600 dark:border-white/[0.08] dark:bg-white/[0.06] dark:text-slate-300",
    blue:
      "border-blue-200/80 bg-blue-50 text-blue-700 dark:border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-300",
    emerald:
      "border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300",
    crimson:
      "border-blue-200/80 bg-blue-50 text-blue-700 dark:border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-300",
    dark:
      "border-slate-800 bg-slate-900 text-white dark:border-white/10 dark:bg-white/10 dark:text-white",
    danger:
      "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/15 dark:text-rose-300",
    sky:
      "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-500/25 dark:bg-sky-500/15 dark:text-sky-300",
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
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
            <span className="h-1.5 w-1.5 rounded-full bg-[#1D4ED8] dark:bg-blue-400" />
            {eyebrow}
          </div>
        )}
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-slate-900 sm:text-[26px] dark:text-white">
          {title}
        </h1>
        {subtitle && (
          <p className="max-w-2xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">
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
        "relative h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10",
        className
      )}
    >
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ type: "spring", stiffness: 120, damping: 22 }}
        className="relative h-full overflow-hidden rounded-full bg-[#1D4ED8] dark:bg-[#2563EB]"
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
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {label}
        </span>
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-150",
            accent
              ? "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400"
              : "bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300"
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-3 text-2xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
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
    <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#E2E6EE] bg-white p-1 shadow-2xs dark:border-white/[0.08] dark:bg-[#161922] dark:shadow-none">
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
                ? "text-white"
                : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
            )}
          >
            {isActive && (
              <motion.span
                layoutId={`tab-pill-${uid}`}
                transition={SPRING_SNAPPY}
                className="pointer-events-none absolute inset-0 rounded-lg bg-[#1D4ED8] dark:bg-[#2563EB]"
              />
            )}
            <span className="relative z-10">{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={cn(
                  "relative z-10 rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums",
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600 dark:bg-white/[0.08] dark:text-slate-300"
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
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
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
