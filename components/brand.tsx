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
              ? "border-white/10 bg-[#141417]"
              : "border-zinc-200 bg-white dark:border-white/10 dark:bg-[#141417]"
          )}
        >
          <span className="font-sans text-[13px] font-extrabold tracking-tighter text-[#E11D48] leading-none">
            IN
          </span>
        </span>
      ) : (
        <span className="pointer-events-none inline-flex items-baseline gap-1.5">
          {/* Clean red IELTS (NO ™ symbol) + crisp white/ink Nova */}
          <span
            className={cn(
              "font-sans font-extrabold tracking-[-0.04em] text-[#E11D48] leading-none",
              wordSize
            )}
          >
            IELTS
          </span>
          <span
            className={cn(
              "font-sans font-semibold tracking-[-0.02em] leading-none",
              wordSize,
              onDark ? "text-white" : "text-zinc-950 dark:text-white"
            )}
          >
            Nova
          </span>
          {subtitle && (
            <span
              className={cn(
                "ml-1 text-[11px] font-medium",
                onDark ? "text-zinc-500" : "text-zinc-400 dark:text-zinc-500"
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
