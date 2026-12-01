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
              ? "border-[#2E2D2A] bg-[#232220]"
              : "border-[#E5E2DC] bg-white dark:border-[#2E2D2A] dark:bg-[#232220]"
          )}
        >
          <span className="font-sans text-[13px] font-extrabold tracking-tighter text-[#B91C1C] dark:text-[#E05263] leading-none">
            IN
          </span>
        </span>
      ) : (
        <span className="pointer-events-none inline-flex items-baseline gap-1.5">
          {/* Warm Academic Crimson IELTS (NO ™) + Editorial Espresso/Ivory Nova */}
          <span
            className={cn(
              "font-sans font-extrabold tracking-[-0.04em] leading-none",
              onDark
                ? "text-[#E05263]"
                : "text-[#B91C1C] dark:text-[#E05263]",
              wordSize
            )}
          >
            IELTS
          </span>
          <span
            className={cn(
              "font-sans font-semibold tracking-[-0.02em] leading-none",
              wordSize,
              onDark ? "text-[#F5F4F0]" : "text-[#181715] dark:text-[#F5F4F0]"
            )}
          >
            Nova
          </span>
          {subtitle && (
            <span
              className={cn(
                "ml-1 text-[11px] font-medium",
                onDark
                  ? "text-[#8A867E]"
                  : "text-[#7D7970] dark:text-[#8A867E]"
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
