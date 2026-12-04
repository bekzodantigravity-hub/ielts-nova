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
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#E6DEC8] px-6 text-[#1E1A14] dark:bg-[var(--dt-shell)] dark:text-[var(--dt-text)] select-none cursor-pointer"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="relative z-10 flex flex-col items-center"
          >
            <div className="flex items-baseline gap-2.5">
              <span className="font-sans text-4xl font-extrabold tracking-[-0.04em] text-[#DC2626] dark:text-[#E11D48] sm:text-5xl leading-none">
                IELTS
              </span>
              <span className="font-sans text-4xl font-semibold tracking-[-0.02em] text-[#1E1A14] dark:text-[var(--dt-text)] sm:text-5xl leading-none">
                Nova
              </span>
            </div>

            <div className="mt-6 h-[2px] w-32 overflow-hidden rounded-full bg-[#D4C9B0] dark:bg-[var(--dt-border-shell)]">
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: "0%" }}
                transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full bg-[#B45309] dark:bg-[var(--dt-accent-hover)]"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
