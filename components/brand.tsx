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
              ? "border-white/[0.08] bg-[#161922]"
              : "border-[#E2E6EE] bg-white shadow-xs dark:border-white/[0.08] dark:bg-[#161922]"
          )}
        >
          <span className="font-sans text-[13px] font-extrabold tracking-tighter text-[#E11D48] dark:text-[#FB7185] leading-none">
            IN
          </span>
        </span>
      ) : (
        <span className="pointer-events-none inline-flex items-baseline gap-1.5">
          {/* Brand IELTS Red (NO ™) + Crisp Slate/White Nova */}
          <span
            className={cn(
              "font-sans font-extrabold tracking-[-0.04em] leading-none",
              onDark
                ? "text-[#FB7185]"
                : "text-[#E11D48] dark:text-[#FB7185]",
              wordSize
            )}
          >
            IELTS
          </span>
          <span
            className={cn(
              "font-sans font-semibold tracking-[-0.02em] leading-none",
              wordSize,
              onDark ? "text-slate-50" : "text-slate-900 dark:text-slate-50"
            )}
          >
            Nova
          </span>
          {subtitle && (
            <span
              className={cn(
                "ml-1 text-[11px] font-medium",
                onDark
                  ? "text-slate-400"
                  : "text-slate-500 dark:text-slate-400"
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
