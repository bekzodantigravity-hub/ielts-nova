"use client";

import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import {
  type MouseEvent,
  type ReactNode,
  useEffect,
  useRef,
} from "react";
import { cn } from "@/lib/utils";

export const SPRING_SNAPPY = {
  type: "spring" as const,
  stiffness: 360,
  damping: 28,
  mass: 0.8,
};

export const SPRING_FLUID = {
  type: "spring" as const,
  stiffness: 240,
  damping: 26,
  mass: 0.86,
};

export const SPRING_TACTILE = {
  type: "spring" as const,
  stiffness: 440,
  damping: 26,
  mass: 0.68,
};

export function ScrollProgressBar({ className }: { className?: string }) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: "0% 50%" }}
      className={cn(
        "pointer-events-none fixed top-0 right-0 left-0 z-50 h-[2px] bg-blue-600 dark:bg-blue-500",
        className
      )}
    />
  );
}

export function AnimatedWords({
  text,
  className,
  delay = 0.04,
  stagger = 0.02,
}: {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
}) {
  const words = text.split(" ").filter(Boolean);
  return (
    <span className={cn("inline-flex flex-wrap justify-center gap-x-[0.26em]", className)}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-hidden py-0.5">
          <motion.span
            initial={{ opacity: 0, filter: "blur(4px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            transition={{
              duration: 0.16,
              ease: "easeOut",
              delay: delay + idx * stagger,
            }}
            className="inline-block"
          >
            {word}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

export function TactileButton({
  children,
  className,
  sheen = true,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { sheen?: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        "cursor-pointer transition-all duration-150 active:scale-[0.99]",
        sheen && "btn-sheen",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function PageRouteTransition({
  routeKey,
  children,
}: {
  routeKey: string;
  children: ReactNode;
}) {
  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.14, ease: "easeOut" }}
      className="w-full"
    >
      {children}
    </motion.div>
  );
}

export function StaggerContainer({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
  delayChildren?: number;
  staggerChildren?: number;
}) {
  return <div className={className}>{children}</div>;
}

export function StaggerItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={className}>{children}</div>;
}

export function ScrollReveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  direction?: "up" | "left" | "right" | "scale";
  once?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{
        duration: 0.2,
        ease: "easeOut",
        delay,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ParallaxShowcase({
  children,
  className,
  offset = 18,
}: {
  children: ReactNode;
  className?: string;
  offset?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const rawY = useTransform(scrollYProgress, [0, 0.5, 1], [offset, 0, -offset]);
  const y = useSpring(rawY, { stiffness: 180, damping: 28 });

  return (
    <motion.div ref={ref} style={{ y }} className={className}>
      {children}
    </motion.div>
  );
}

export function SpotlightSurface({
  children,
  className,
  hoverLift = false,
}: {
  children: ReactNode;
  className?: string;
  hoverLift?: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--spot-x", `${e.clientX - rect.left}px`);
    el.style.setProperty("--spot-y", `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      className={cn(
        "nova-spotlight rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_rgba(15,23,42,0.04)] transition-all duration-200 dark:border-white/[0.08] dark:bg-[#111827] dark:shadow-none",
        hoverLift &&
          "hover:border-blue-200 hover:shadow-[0_4px_12px_rgba(15,23,42,0.06),0_12px_28px_rgba(37,99,235,0.06)] dark:hover:border-blue-500/30 dark:hover:bg-[#151F32]",
        className
      )}
    >
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

export function AnimatedNumber({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  className,
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const prevValRef = useRef(value);

  const format = (v: number) => `${prefix}${v.toFixed(decimals)}${suffix}`;

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;
    const start = prevValRef.current;
    const end = value;
    prevValRef.current = value;
    if (start === end) {
      el.textContent = format(end);
      return;
    }
    const startTime = performance.now();
    const duration = 260;
    let rafId: number;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const ease = 1 - Math.pow(1 - progress, 3);
      const current = start + (end - start) * ease;
      if (el) el.textContent = format(current);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else if (el) {
        el.textContent = format(end);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, decimals, prefix, suffix]);

  return (
    <span ref={spanRef} className={cn("tabular-nums", className)}>
      {format(value)}
    </span>
  );
}

export function PortalTransitionOverlay({
  open,
  userName,
  userEmail,
  userPicture,
  verifiedLabel,
  launchingLabel,
}: {
  open: boolean;
  userName?: string;
  userEmail?: string;
  userPicture?: string;
  verifiedLabel: string;
  launchingLabel: string;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="nova-portal-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-100 flex flex-col items-center justify-center bg-[#F8F9FB]/96 px-6 backdrop-blur-xl dark:bg-[#0B1120]/96"
        >
          <div className="bg-hero-grid pointer-events-none absolute inset-0" />

          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={SPRING_SNAPPY}
            className="relative z-10 flex w-full max-w-md flex-col items-center rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-xl shadow-slate-900/5 dark:border-white/[0.08] dark:bg-[#111827]"
          >
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-start font-sans text-2xl font-extrabold tracking-[-0.04em] text-[#E11D48] leading-none">
                <span>IELTS</span>
                <span className="ml-0.5 text-[9px] font-bold">TM</span>
              </span>
              <span className="h-5 w-px bg-slate-200 dark:bg-slate-700" />
              <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-50">
                Nova
              </span>
            </div>

            <div className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {verifiedLabel}
            </div>

            {userName && (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-2.5 dark:border-white/[0.08] dark:bg-[#151F32]">
                {userPicture &&
                !userPicture.includes("backgroundColor=059669") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={userPicture}
                    alt={userName}
                    referrerPolicy="no-referrer"
                    className="h-9 w-9 rounded-full border border-slate-200 object-cover dark:border-white/10"
                  />
                ) : (
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                    {userName[0]?.toUpperCase() ?? "C"}
                  </span>
                )}
                <div className="text-left">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {userName}
                  </div>
                  {userEmail && (
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {userEmail}
                    </div>
                  )}
                </div>
              </div>
            )}

            <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
              {launchingLabel}
            </p>

            <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <motion.div
                initial={{ width: "8%" }}
                animate={{ width: "100%" }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="h-full rounded-full bg-blue-600 dark:bg-blue-500"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
