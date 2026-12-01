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
    }, 640);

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
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#0B1120] px-6 text-slate-50 select-none cursor-pointer"
        >
          <div className="bg-hero-grid pointer-events-none absolute inset-0 opacity-60" />

          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="relative z-10 flex flex-col items-center"
          >
            <div className="flex items-center gap-3.5">
              <span className="inline-flex items-start font-sans text-4xl font-extrabold tracking-[-0.04em] text-[#E11D48] sm:text-5xl leading-none">
                <span>IELTS</span>
                <span className="ml-0.5 mt-0.5 text-xs font-bold tracking-normal">
                  TM
                </span>
              </span>
              <span className="h-9 w-px bg-slate-700" />
              <div className="flex flex-col leading-none">
                <span className="text-xl font-bold tracking-[-0.02em] text-white sm:text-2xl">
                  Nova
                </span>
                <span className="mt-1 text-[11px] font-medium text-slate-400">
                  CDI Examination Suite
                </span>
              </div>
            </div>

            <div className="mt-7 h-1 w-40 overflow-hidden rounded-full bg-slate-800">
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: "0%" }}
                transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full rounded-full bg-blue-500"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
