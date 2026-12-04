import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  compact?: boolean;
  href?: string;
  subtitle?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  onDark?: boolean;
}

export function BrandLogo({
  compact = false,
  href = "/dashboard",
  subtitle,
  className,
  size = "md",
  onDark = false,
}: BrandLogoProps) {
  const wordSize =
    size === "lg"
      ? "text-[22px]"
      : size === "sm"
        ? "text-[15px]"
        : "text-[17px]";

  const content = (
    <span
      className={cn(
        "pointer-events-none group inline-flex items-center gap-2 select-none",
        className
      )}
    >
      {compact ? (
        <span
          className={cn(
            "pointer-events-none flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
            onDark
              ? "border-[#243B5A] bg-[#13233A]"
              : "border-[var(--lt-border-shell)] bg-[var(--lt-surface)] shadow-xs dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)]"
          )}
        >
          <span className="font-sans text-[13px] font-extrabold tracking-tighter text-[#1D4ED8] dark:text-[#3B82F6] leading-none">
            IN
          </span>
        </span>
      ) : (
        <span className="pointer-events-none inline-flex items-center gap-2">
          {/* Crisp Royal Blue Nova Emblem + Blue IELTS Wordmark */}
          <span className="pointer-events-none inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-[#3B82F6] via-[#2563EB] to-[#1D4ED8] shadow-xs ring-1 ring-white/20">
            <svg
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5 text-white"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M5.5 18.5V5.5H8.8L15.2 13.7V5.5H18.5V18.5H15.3L8.8 10.1V18.5H5.5Z" />
            </svg>
          </span>
          <span className="pointer-events-none inline-flex items-baseline gap-1.5">
            <span
              className={cn(
                "font-sans font-extrabold tracking-[-0.04em] leading-none",
                onDark
                  ? "text-[#3B82F6]"
                  : "text-[#1D4ED8] dark:text-[#3B82F6]",
                wordSize
              )}
            >
              IELTS
            </span>
            <span
              className={cn(
                "font-sans font-semibold tracking-[-0.02em] leading-none",
                wordSize,
                onDark
                  ? "text-[#F8FAFC]"
                  : "text-[var(--lt-text)] dark:text-[var(--dt-text)]"
              )}
            >
              Nova
            </span>
            {subtitle && (
              <span
                className={cn(
                  "ml-1 text-[11px] font-medium",
                  onDark
                    ? "text-[#8BA0BD]"
                    : "text-[var(--lt-muted)] dark:text-[var(--dt-muted)]"
                )}
              >
                {subtitle}
              </span>
            )}
          </span>
        </span>
      )}
    </span>
  );

  if (!href) return content;
  return (
    <Link
      href={href}
      prefetch={true}
      className="relative z-20 cursor-pointer focus:outline-none"
    >
      {content}
    </Link>
  );
}
