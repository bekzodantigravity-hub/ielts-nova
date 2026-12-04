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
              : "border-[#D4C9B0] bg-[#F8F4EA] shadow-xs dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)]"
          )}
        >
          <span className="font-sans text-[13px] font-extrabold tracking-tighter text-[#DC2626] dark:text-[#E11D48] leading-none">
            IN
          </span>
        </span>
      ) : (
        <span className="pointer-events-none inline-flex items-baseline gap-1.5">
          {/* Brand IELTS Red (NO ™) + Espresso (#1E1A14) Light / Crisp White (#F8FAFC) Dark */}
          <span
            className={cn(
              "font-sans font-extrabold tracking-[-0.04em] leading-none",
              onDark
                ? "text-[#E11D48]"
                : "text-[#DC2626] dark:text-[#E11D48]",
              wordSize
            )}
          >
            IELTS
          </span>
          <span
            className={cn(
              "font-sans font-semibold tracking-[-0.02em] leading-none",
              wordSize,
              onDark ? "text-[#F8FAFC]" : "text-[#1E1A14] dark:text-[var(--dt-text)]"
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
                  : "text-[#786D5B] dark:text-[var(--dt-muted)]"
              )}
            >
              {subtitle}
            </span>
          )}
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
