"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { type ReactNode, useId } from "react";
import { cn } from "@/lib/utils";
import {
  AnimatedNumber,
  SPRING_SNAPPY,
  SpotlightSurface,
} from "./motion";

// Primary CTA: Authoritative Obsidian Ink (Light) / Crisp Pure White (Dark)
export const btnPrimary =
  "btn-sheen relative z-20 inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-950 px-4 py-2.5 text-sm font-medium text-white shadow-2xs transition-colors duration-150 hover:bg-zinc-800 disabled:pointer-events-none disabled:opacity-45 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200 cursor-pointer select-none";

// Accent CTA: Surgical Official IELTS Crimson (reserved for primary exam launch)
export const btnCrimson =
  "btn-sheen relative z-20 inline-flex items-center justify-center gap-2 rounded-lg bg-[#C8102E] px-4 py-2.5 text-sm font-medium text-white shadow-2xs transition-colors duration-150 hover:bg-[#A60D26] disabled:pointer-events-none disabled:opacity-45 cursor-pointer select-none";

export const btnContrast = btnPrimary;

// Secondary CTA: Crisp 1px Architectural Surface
export const btnOutline =
  "relative z-20 inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-200/90 bg-white px-4 py-2.5 text-sm font-medium text-zinc-900 shadow-2xs transition-colors duration-150 hover:border-zinc-300 hover:bg-zinc-50 disabled:pointer-events-none disabled:opacity-45 dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-100 dark:hover:border-zinc-700 dark:hover:bg-zinc-900 cursor-pointer select-none";

// Quiet Ghost Action
export const btnGhost =
  "relative z-20 inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-100 cursor-pointer select-none";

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
  tone?: "neutral" | "emerald" | "crimson" | "dark" | "danger" | "sky";
  mono?: boolean;
  className?: string;
}) {
  const tones = {
    neutral:
      "border-zinc-200/90 bg-zinc-100/80 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300",
    // Unified clean monochrome tag (replaces old AI emerald badges globally)
    emerald:
      "border-zinc-200 bg-zinc-100 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800/90 dark:text-zinc-100",
    crimson:
      "border-[#C8102E]/20 bg-[#C8102E]/[0.07] text-[#C8102E] dark:border-[#C8102E]/35 dark:bg-[#C8102E]/15 dark:text-[#FF6B7F]",
    dark:
      "border-zinc-900 bg-zinc-950 text-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100",
    danger:
      "border-red-500/25 bg-red-500/10 text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-400",
    sky:
      "border-zinc-200 bg-white text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-tight",
        mono && "font-mono uppercase tracking-[0.06em]",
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
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING_SNAPPY}
      className="mb-6 flex flex-col gap-4 border-b border-zinc-200/80 pb-5 sm:flex-row sm:items-end sm:justify-between dark:border-zinc-800/80"
    >
      <div className="space-y-1.5">
        {eyebrow && (
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C8102E]" />
            {eyebrow}
          </div>
        )}
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-zinc-950 sm:text-[28px] dark:text-zinc-50">
          {title}
        </h1>
        {subtitle && (
          <p className="max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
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
        "relative h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800",
        className
      )}
    >
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ type: "spring", stiffness: 120, damping: 22 }}
        className="relative h-full overflow-hidden rounded-full bg-zinc-950 dark:bg-zinc-100"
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
        <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
          {label}
        </span>
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors duration-150",
            accent
              ? "border-[#C8102E]/20 bg-[#C8102E]/[0.06] text-[#C8102E] dark:border-[#C8102E]/30 dark:bg-[#C8102E]/15 dark:text-[#FF6B7F]"
              : "border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-3 font-mono text-2xl font-semibold tracking-tight tabular-nums text-zinc-950 dark:text-zinc-50">
        {typeof value === "number" ? <AnimatedNumber value={value} /> : value}
      </div>
      {hint && (
        <div className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">{hint}</div>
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
    <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-zinc-200/90 bg-zinc-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-900/80">
      {tabs.map((tab) => {
        const isActive = tab.id === active;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={cn(
              "relative inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 cursor-pointer",
              isActive
                ? "text-white dark:text-zinc-950"
                : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
            )}
          >
            {isActive && (
              <motion.span
                layoutId={`tab-pill-${uid}`}
                transition={SPRING_SNAPPY}
                className="pointer-events-none absolute inset-0 rounded-md bg-zinc-950 shadow-2xs dark:bg-zinc-100"
              />
            )}
            <span className="relative z-10">{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={cn(
                  "relative z-10 rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums",
                  isActive
                    ? "bg-white/15 text-white dark:bg-zinc-950/15 dark:text-zinc-950"
                    : "bg-zinc-200/80 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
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
      initial={{ opacity: 0, scale: 0.98, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={SPRING_SNAPPY}
    >
      <Card className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-zinc-950 dark:text-zinc-100">
          {title}
        </h3>
        <p className="mt-1.5 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
          {description}
        </p>
        {action && <div className="mt-5">{action}</div>}
      </Card>
    </motion.div>
  );
}
