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
        "pointer-events-none fixed top-0 right-0 left-0 z-50 h-[2px] bg-[var(--lt-accent)] dark:bg-[var(--dt-accent-hover)]",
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
        "nova-spotlight nova-card-depth rounded-xl border border-[var(--lt-border-card)] bg-[var(--lt-surface)] shadow-[0_2px_8px_rgba(68,52,26,0.05)] transition-all duration-150 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)]",
        hoverLift &&
          "nova-card-depth-hover hover:border-[var(--lt-border-hover)] hover:shadow-[0_4px_14px_rgba(68,52,26,0.09)] dark:hover:border-[var(--dt-border-hover)] dark:hover:bg-[var(--dt-surface-hover)]",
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
          className="fixed inset-0 z-100 flex flex-col items-center justify-center bg-[var(--lt-shell)]/96 px-6 backdrop-blur-xl dark:bg-[var(--dt-shell)]/96"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={SPRING_SNAPPY}
            className="relative z-10 flex w-full max-w-md flex-col items-center rounded-2xl border border-[var(--lt-border-card)] bg-[var(--lt-surface)] p-8 text-center text-[var(--lt-text)] shadow-[0_8px_30px_rgba(68,52,26,0.12)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text)]"
          >
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold tracking-[-0.04em] text-[#DC2626] dark:text-[#E11D48]">
                IELTS
              </span>
              <span className="text-2xl font-semibold tracking-[-0.02em]">
                Nova
              </span>
            </div>

            <div className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[var(--lt-canvas)] px-3 py-1 text-xs font-medium text-[var(--lt-accent-soft-text)] dark:bg-[var(--dt-elevated)] dark:text-[var(--dt-accent-soft-text)]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-hover)]" />
              {verifiedLabel}
            </div>

            {userName && (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-[var(--lt-border-well)] bg-[var(--lt-well)] px-4 py-2.5 dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)]">
                {userPicture &&
                !userPicture.includes("dicebear.com") &&
                !userPicture.includes("backgroundColor=059669") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={userPicture}
                    alt={userName}
                    referrerPolicy="no-referrer"
                    className="h-9 w-9 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--lt-accent)] text-xs font-semibold text-[var(--lt-accent-fg)] dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)]">
                    {userName.replace(/\s*\([^)]*\)\s*/g, " ").trim()[0]?.toUpperCase() ?? "C"}
                  </span>
                )}
                <div className="text-left">
                  <div className="text-sm font-semibold">{userName}</div>
                  {userEmail && (
                    <div className="text-xs text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                      {userEmail}
                    </div>
                  )}
                </div>
              </div>
            )}

            <p className="mt-4 text-sm text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
              {launchingLabel}
            </p>

            <div className="mt-5 h-1 w-full overflow-hidden rounded-full bg-[var(--lt-border-card)] dark:bg-[var(--dt-border-card)]">
              <motion.div
                initial={{ width: "8%" }}
                animate={{ width: "100%" }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="h-full rounded-full bg-[var(--lt-accent)] dark:bg-[var(--dt-accent-hover)]"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
