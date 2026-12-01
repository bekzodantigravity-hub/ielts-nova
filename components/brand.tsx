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
      ? "text-[26px]"
      : size === "sm"
        ? "text-[17px]"
        : "text-[20px]";

  const content = (
    <span
      className={cn(
        "pointer-events-none group inline-flex items-center gap-2.5 select-none",
        className
      )}
    >
      {compact ? (
        <span className="pointer-events-none relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white shadow-2xs dark:border-zinc-800 dark:bg-zinc-950">
          <span className="font-sans text-[15px] font-black tracking-tighter text-[#C8102E] leading-none">
            IE
          </span>
          <span className="absolute right-2 bottom-1 left-2 h-[2px] rounded-full bg-[#C8102E]" />
        </span>
      ) : (
        <span className="pointer-events-none inline-flex items-center gap-2.5">
          {/* Official-inspired crisp crimson IELTS™ wordmark */}
          <span
            className={cn(
              "inline-flex items-start font-sans font-black tracking-[-0.04em] text-[#C8102E] leading-none",
              wordSize
            )}
          >
            <span>IELTS</span>
            <span className="ml-[1px] mt-[1px] text-[8px] font-extrabold tracking-normal text-[#C8102E]">
              TM
            </span>
          </span>

          <span className="h-5 w-px bg-zinc-200 dark:bg-zinc-800" />

          <span className="flex flex-col leading-none">
            <span className="text-[12px] font-bold tracking-[0.16em] text-zinc-950 uppercase dark:text-zinc-50">
              NOVA
            </span>
            {subtitle && (
              <span className="mt-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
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
