"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { type ReactNode, useId } from "react";
import { cn } from "@/lib/utils";
import { AnimatedNumber, SPRING_SNAPPY, SpotlightSurface } from "./motion";

// Primary CTA: Editorial Warm Espresso Ink (Light) / Soft Warm Sand-Ivory (Dark)
export const btnPrimary =
  "btn-sheen relative z-20 inline-flex items-center justify-center gap-2 rounded-xl bg-[#1F1E1C] px-4 py-2.5 text-sm font-medium text-[#FAF9F6] transition-colors duration-150 hover:bg-[#33312E] disabled:pointer-events-none disabled:opacity-45 dark:bg-[#EFECE6] dark:text-[#181715] dark:hover:bg-white cursor-pointer select-none";

// Quiet Card Action Button (warm stone surface — never glaring white bars on dark cards!)
export const btnSoft =
  "relative z-20 inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E2DC] bg-white px-4 py-2.5 text-sm font-medium text-[#181715] transition-colors duration-150 hover:border-[#CFCBC2] hover:bg-[#F4F3EF] disabled:pointer-events-none disabled:opacity-45 dark:border-[#383631] dark:bg-[#2B2A27] dark:text-[#F5F4F0] dark:hover:border-[#4A4740] dark:hover:bg-[#34322E] cursor-pointer select-none";

export const btnWhite = btnPrimary;
export const btnCrimson = btnPrimary;
export const btnContrast = btnPrimary;

// Secondary Outline CTA
export const btnOutline =
  "relative z-20 inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E2DC] bg-white px-4 py-2.5 text-sm font-medium text-[#47443E] transition-colors duration-150 hover:border-[#CFCBC2] hover:bg-[#FAF9F6] hover:text-[#181715] disabled:pointer-events-none disabled:opacity-45 dark:border-[#32312D] dark:bg-[#232220] dark:text-[#D1CDC4] dark:hover:border-[#44423C] dark:hover:bg-[#2C2B28] dark:hover:text-[#F5F4F0] cursor-pointer select-none";

export const btnGhost =
  "relative z-20 inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[#615E57] transition-colors duration-150 hover:bg-[#F4F3EF] hover:text-[#181715] dark:text-[#A8A49B] dark:hover:bg-white/[0.06] dark:hover:text-[#F5F4F0] cursor-pointer select-none";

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
      "border-[#E5E2DC] bg-[#F4F3EF] text-[#5C5952] dark:border-[#34322E] dark:bg-[#2B2A27] dark:text-[#C4C0B7]",
    blue:
      "border-[#E5E2DC] bg-[#F4F3EF] text-[#181715] dark:border-[#3A3833] dark:bg-[#2E2D29] dark:text-[#EFECE6]",
    emerald:
      "border-[#E5E2DC] bg-[#F4F3EF] text-[#181715] dark:border-[#3A3833] dark:bg-[#2E2D29] dark:text-[#EFECE6]",
    crimson:
      "border-[#B91C1C]/20 bg-[#B91C1C]/[0.06] text-[#991B1B] dark:border-[#E05263]/25 dark:bg-[#E05263]/12 dark:text-[#F28B97]",
    dark:
      "border-[#1F1E1C] bg-[#1F1E1C] text-[#FAF9F6] dark:border-[#3A3833] dark:bg-[#32312D] dark:text-[#F5F4F0]",
    danger:
      "border-[#B91C1C]/20 bg-[#B91C1C]/[0.06] text-[#991B1B] dark:border-[#E05263]/25 dark:bg-[#E05263]/12 dark:text-[#F28B97]",
    sky:
      "border-[#E5E2DC] bg-white text-[#5C5952] dark:border-[#34322E] dark:bg-[#2B2A27] dark:text-[#C4C0B7]",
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
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7D7970] dark:text-[#9E9A90]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#B91C1C] dark:bg-[#E05263]" />
            {eyebrow}
          </div>
        )}
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#181715] sm:text-[26px] dark:text-[#F5F4F0]">
          {title}
        </h1>
        {subtitle && (
          <p className="max-w-2xl text-sm leading-relaxed text-[#615E57] dark:text-[#A8A49B]">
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
        "relative h-1.5 w-full overflow-hidden rounded-full bg-[#E7E5DF] dark:bg-[#32312D]",
        className
      )}
    >
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ type: "spring", stiffness: 120, damping: 22 }}
        className="relative h-full overflow-hidden rounded-full bg-[#1F1E1C] dark:bg-[#EFECE6]"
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
        <span className="text-xs font-medium text-[#7D7970] dark:text-[#9E9A90]">
          {label}
        </span>
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-150",
            accent
              ? "bg-[#B91C1C]/[0.08] text-[#B91C1C] dark:bg-[#E05263]/15 dark:text-[#E05263]"
              : "bg-[#F4F3EF] text-[#5C5952] dark:bg-[#2C2B28] dark:text-[#C4C0B7]"
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-3 text-2xl font-semibold tracking-tight tabular-nums text-[#181715] dark:text-[#F5F4F0]">
        {typeof value === "number" ? <AnimatedNumber value={value} /> : value}
      </div>
      {hint && (
        <div className="mt-1.5 text-xs text-[#7D7970] dark:text-[#8A867E]">{hint}</div>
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
    <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#E7E5DF] bg-[#F4F3EF] p-1 dark:border-[#32312D] dark:bg-[#232220]">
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
                ? "text-[#181715] dark:text-[#181715]"
                : "text-[#615E57] hover:text-[#181715] dark:text-[#A8A49B] dark:hover:text-[#F5F4F0]"
            )}
          >
            {isActive && (
              <motion.span
                layoutId={`tab-pill-${uid}`}
                transition={SPRING_SNAPPY}
                className="pointer-events-none absolute inset-0 rounded-lg bg-white shadow-[0_1px_2px_rgba(24,23,21,0.08)] dark:bg-[#EFECE6]"
              />
            )}
            <span className="relative z-10">{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={cn(
                  "relative z-10 rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums",
                  isActive
                    ? "bg-[#F4F3EF] text-[#181715] dark:bg-black/10 dark:text-[#181715]"
                    : "bg-black/[0.05] text-[#615E57] dark:bg-white/[0.06] dark:text-[#9E9A90]"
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
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4F3EF] text-[#5C5952] dark:bg-[#2C2B28] dark:text-[#C4C0B7]">
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-[#181715] dark:text-[#F5F4F0]">
          {title}
        </h3>
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#615E57] dark:text-[#A8A49B]">
          {description}
        </p>
        {action && <div className="mt-5">{action}</div>}
      </Card>
    </motion.div>
  );
}
