"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";

interface SplashScreenProps {
  onComplete?: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [visible, setVisible] = useState(false);

  const dismiss = useCallback(() => {
    setVisible(false);
    try {
      sessionStorage.setItem("ielts-nova:splash-seen", "true");
    } catch {}
    onComplete?.();
  }, [onComplete]);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("ielts-nova:splash-seen")) {
        onComplete?.();
        return;
      }
      const params = new URLSearchParams(window.location.search);
      if (params.get("auth") === "required") {
        sessionStorage.setItem("ielts-nova:splash-seen", "true");
        onComplete?.();
        return;
      }
    } catch {}

    setVisible(true);
    const timer = setTimeout(() => {
      dismiss();
    }, 620);

    return () => clearTimeout(timer);
  }, [dismiss, onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="ielts-nova-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          onClick={dismiss}
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[var(--lt-shell)] px-6 text-[var(--lt-text)] dark:bg-[var(--dt-shell)] dark:text-[var(--dt-text)] select-none cursor-pointer"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="relative z-10 flex flex-col items-center"
          >
            <div className="flex items-center gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3B82F6] via-[#2563EB] to-[#1D4ED8] shadow-lg shadow-blue-600/25 ring-1 ring-white/25 sm:h-12 sm:w-12">
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6 text-white"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M5.5 18.5V5.5H8.8L15.2 13.7V5.5H18.5V18.5H15.3L8.8 10.1V18.5H5.5Z" />
                </svg>
              </span>
              <div className="flex items-baseline gap-2">
                <span className="font-sans text-4xl font-extrabold tracking-[-0.04em] text-[#1D4ED8] dark:text-[#3B82F6] sm:text-5xl leading-none">
                  IELTS
                </span>
                <span className="font-sans text-4xl font-semibold tracking-[-0.02em] text-[var(--lt-text)] dark:text-[var(--dt-text)] sm:text-5xl leading-none">
                  Nova
                </span>
              </div>
            </div>

            <div className="mt-6 h-[2px] w-32 overflow-hidden rounded-full bg-[var(--lt-border-shell)] dark:bg-[var(--dt-border-shell)]">
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: "0%" }}
                transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full bg-[#2563EB] dark:bg-[var(--dt-accent-hover)]"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
