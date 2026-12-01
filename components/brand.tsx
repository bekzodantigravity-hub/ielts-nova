import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  compact?: boolean;
  href?: string;
  subtitle?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function BrandLogo({
  compact = false,
  href = "/dashboard",
  subtitle,
  className,
  size = "md",
}: BrandLogoProps) {
  const wordSize =
    size === "lg"
      ? "text-[24px]"
      : size === "sm"
        ? "text-[16px]"
        : "text-[19px]";

  const content = (
    <span
      className={cn(
        "pointer-events-none group inline-flex items-center gap-2.5 select-none",
        className
      )}
    >
      {compact ? (
        <span className="pointer-events-none relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white shadow-2xs dark:border-white/10 dark:bg-[#151F32]">
          <span className="font-sans text-[14px] font-extrabold tracking-tighter text-[#E11D48] leading-none">
            IE
          </span>
        </span>
      ) : (
        <span className="pointer-events-none inline-flex items-center gap-2.5">
          {/* Official IELTS™ crimson brand mark — reserved exclusively for the logo */}
          <span
            className={cn(
              "inline-flex items-start font-sans font-extrabold tracking-[-0.04em] text-[#E11D48] leading-none",
              wordSize
            )}
          >
            <span>IELTS</span>
            <span className="ml-[1px] mt-[1px] text-[8px] font-bold tracking-normal text-[#E11D48]">
              TM
            </span>
          </span>

          <span className="h-4 w-px bg-slate-200 dark:bg-slate-700" />

          <span className="flex flex-col leading-none">
            <span className="text-[14px] font-bold tracking-[-0.02em] text-slate-900 dark:text-slate-50">
              Nova
            </span>
            {subtitle && (
              <span className="mt-0.5 text-[10px] font-medium text-slate-400 dark:text-slate-500">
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
