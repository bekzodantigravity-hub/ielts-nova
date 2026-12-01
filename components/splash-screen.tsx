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
    } catch {
      /* ignore storage errors */
    }

    setVisible(true);
    const timer = setTimeout(() => {
      dismiss();
    }, 680);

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
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#09090B] px-6 text-white select-none cursor-pointer"
        >
          <div className="bg-hero-grid pointer-events-none absolute inset-0 opacity-40" />

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="relative z-10 flex flex-col items-center"
          >
            <div className="flex items-center gap-4">
              <span className="inline-flex items-start font-sans text-5xl font-black tracking-[-0.045em] text-[#D32F2F] sm:text-6xl leading-none">
                <span>IELTS</span>
                <span className="ml-0.5 mt-1 text-sm font-extrabold tracking-normal">
                  TM
                </span>
              </span>
              <span className="h-11 w-px bg-zinc-800" />
              <div className="flex flex-col leading-none">
                <span className="text-lg font-bold tracking-[0.24em] text-zinc-50 uppercase sm:text-xl">
                  NOVA
                </span>
                <span className="mt-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-zinc-500">
                  CDI SUITE
                </span>
              </div>
            </div>

            <div className="mt-7 h-[2px] w-40 overflow-hidden rounded-full bg-zinc-800">
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: "0%" }}
                transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full bg-[#C8102E]"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
