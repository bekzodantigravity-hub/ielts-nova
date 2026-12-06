"use client";

/**
 * Lightweight, non-invasive bridge that connects built-in static HTML tests
 * (public/tests/*.html) to the React orbiting Exam Start overlay in
 * app/test/[testId]/page.tsx — WITHOUT touching Highlight logic, bottom-bar
 * answered/remaining counters, questions, or Band calculation.
 */
export function attachIframeOrbitBridge(
  iframe: HTMLIFrameElement | null,
  fallbackCandidateName: string
): void {
  if (!iframe) return;
  try {
    const doc = iframe.contentDocument;
    const win = iframe.contentWindow;
    if (!doc || !win) return;

    // Avoid attaching twice to the same document instance
    if (doc.documentElement.dataset.novaOrbitBridge === "1") return;
    doc.documentElement.dataset.novaOrbitBridge = "1";

    // Only built-in practice tests have #screen-landing + #studentNameInput
    // (Full Mock has its own direct postMessage integration)
    const landing = doc.getElementById("screen-landing");
    if (!landing) return;

    const startBtn = landing.querySelector<HTMLButtonElement>(
      "button.btn.primary"
    );
    if (!startBtn) return;

    let bypassOnce = false;
    let pendingRequestId: string | null = null;
    let fallbackTimer: number | null = null;

    const runOriginalClick = () => {
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      pendingRequestId = null;
      bypassOnce = true;
      startBtn.click();
    };

    const onMessage = (ev: MessageEvent) => {
      const msg = ev.data;
      if (
        msg &&
        typeof msg === "object" &&
        msg.type === "IELTS_NOVA_ORBIT_START_DONE" &&
        pendingRequestId &&
        msg.requestId === pendingRequestId
      ) {
        runOriginalClick();
      }
    };

    win.addEventListener("message", onMessage);

    landing.addEventListener(
      "click",
      (ev: MouseEvent) => {
        const target = ev.target as Element | null;
        const clickedStart = target?.closest?.("button.btn.primary");
        if (!clickedStart || clickedStart !== startBtn) return;

        if (bypassOnce) {
          bypassOnce = false;
          return;
        }
        // Intercept only while landing screen is active
        if (!landing.classList.contains("active")) return;

        ev.preventDefault();
        ev.stopPropagation();
        ev.stopImmediatePropagation();

        const nameInput = doc.getElementById(
          "studentNameInput"
        ) as HTMLInputElement | null;
        const candidateName =
          (nameInput?.value || "").trim() ||
          fallbackCandidateName.trim() ||
          "IELTS Candidate";

        const reqId = `orbit_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        pendingRequestId = reqId;

        try {
          window.postMessage(
            {
              type: "IELTS_NOVA_ORBIT_START",
              candidateName,
              requestId: reqId,
              source: "practice-landing",
            },
            "*"
          );
        } catch {
          runOriginalClick();
          return;
        }

        // Safety fallback in case parent doesn't acknowledge
        fallbackTimer = window.setTimeout(() => {
          if (pendingRequestId === reqId) {
            runOriginalClick();
          }
        }, 2200);
      },
      true
    );
  } catch {
    // Ignore cross-origin or detached iframe errors safely
  }
}
