"use client";

export type TestHighlightColor = "yellow" | "green" | "orange" | "red";

const COLORS: Array<{
  id: TestHighlightColor;
  label: string;
  swatch: string;
}> = [
  { id: "yellow", label: "Sariq", swatch: "#facc15" },
  { id: "green", label: "Yashil", swatch: "#4ade80" },
  { id: "orange", label: "Olovrang", swatch: "#fb923c" },
  { id: "red", label: "Qizil", swatch: "#f87171" },
];

const HIGHLIGHT_CSS = `
mark.uhl[data-hl-color="yellow"],
.hl-mark[data-hl-color="yellow"],
.user-highlight[data-hl-color="yellow"] {
  background: #fde047 !important;
  color: #111827 !important;
}
mark.uhl[data-hl-color="green"],
.hl-mark[data-hl-color="green"],
.user-highlight[data-hl-color="green"] {
  background: #86efac !important;
  color: #052e16 !important;
}
mark.uhl[data-hl-color="orange"],
.hl-mark[data-hl-color="orange"],
.user-highlight[data-hl-color="orange"] {
  background: #fdba74 !important;
  color: #431407 !important;
}
mark.uhl[data-hl-color="red"],
.hl-mark[data-hl-color="red"],
.user-highlight[data-hl-color="red"] {
  background: #fca5a5 !important;
  color: #450a0a !important;
}

/* Dark / High-contrast exam overrides */
html.dark mark.uhl[data-hl-color="yellow"],
body.dark mark.uhl[data-hl-color="yellow"],
body.contrast-wb mark.uhl[data-hl-color="yellow"],
body.contrast-yb mark.uhl[data-hl-color="yellow"],
[data-theme="dark"] mark.uhl[data-hl-color="yellow"],
html.dark .hl-mark[data-hl-color="yellow"],
body.dark .hl-mark[data-hl-color="yellow"],
body.contrast-wb .hl-mark[data-hl-color="yellow"],
[data-theme="dark"] .hl-mark[data-hl-color="yellow"],
html.dark .user-highlight[data-hl-color="yellow"],
body.dark .user-highlight[data-hl-color="yellow"],
[data-theme="dark"] .user-highlight[data-hl-color="yellow"] {
  background: #eab308 !important;
  color: #111827 !important;
}
html.dark mark.uhl[data-hl-color="green"],
body.dark mark.uhl[data-hl-color="green"],
body.contrast-wb mark.uhl[data-hl-color="green"],
body.contrast-yb mark.uhl[data-hl-color="green"],
[data-theme="dark"] mark.uhl[data-hl-color="green"],
html.dark .hl-mark[data-hl-color="green"],
body.dark .hl-mark[data-hl-color="green"],
body.contrast-wb .hl-mark[data-hl-color="green"],
[data-theme="dark"] .hl-mark[data-hl-color="green"],
html.dark .user-highlight[data-hl-color="green"],
body.dark .user-highlight[data-hl-color="green"],
[data-theme="dark"] .user-highlight[data-hl-color="green"] {
  background: #22c55e !important;
  color: #052e16 !important;
}
html.dark mark.uhl[data-hl-color="orange"],
body.dark mark.uhl[data-hl-color="orange"],
body.contrast-wb mark.uhl[data-hl-color="orange"],
body.contrast-yb mark.uhl[data-hl-color="orange"],
[data-theme="dark"] mark.uhl[data-hl-color="orange"],
html.dark .hl-mark[data-hl-color="orange"],
body.dark .hl-mark[data-hl-color="orange"],
body.contrast-wb .hl-mark[data-hl-color="orange"],
[data-theme="dark"] .hl-mark[data-hl-color="orange"],
html.dark .user-highlight[data-hl-color="orange"],
body.dark .user-highlight[data-hl-color="orange"],
[data-theme="dark"] .user-highlight[data-hl-color="orange"] {
  background: #f97316 !important;
  color: #ffffff !important;
}
html.dark mark.uhl[data-hl-color="red"],
body.dark mark.uhl[data-hl-color="red"],
body.contrast-wb mark.uhl[data-hl-color="red"],
body.contrast-yb mark.uhl[data-hl-color="red"],
[data-theme="dark"] mark.uhl[data-hl-color="red"],
html.dark .hl-mark[data-hl-color="red"],
body.dark .hl-mark[data-hl-color="red"],
body.contrast-wb .hl-mark[data-hl-color="red"],
[data-theme="dark"] .hl-mark[data-hl-color="red"],
html.dark .user-highlight[data-hl-color="red"],
body.dark .user-highlight[data-hl-color="red"],
[data-theme="dark"] .user-highlight[data-hl-color="red"] {
  background: #ef4444 !important;
  color: #ffffff !important;
}

.nova-hl-swatches {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 4px;
}
.nova-hl-dot {
  width: 20px !important;
  height: 20px !important;
  min-width: 20px !important;
  padding: 0 !important;
  border-radius: 9999px !important;
  border: 2px solid rgba(255, 255, 255, 0.78) !important;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28) !important;
  cursor: pointer !important;
  transition: transform 0.12s ease !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
}
.nova-hl-dot:hover {
  transform: scale(1.16) !important;
}
`;

export function enhanceIframeHighlighter(iframe: HTMLIFrameElement | null) {
  if (!iframe) return;
  let doc: Document | null = null;
  try {
    doc = iframe.contentDocument;
  } catch {
    return;
  }
  if (!doc || !doc.head || doc.getElementById("nova-4color-hl-css")) return;

  // 1) Inject 4-color highlight CSS rules (Light + Dark)
  const style = doc.createElement("style");
  style.id = "nova-4color-hl-css";
  style.textContent = HIGHLIGHT_CSS;
  doc.head.appendChild(style);

  let activeColor: TestHighlightColor = "yellow";
  let taggingActive = false;

  // 2) Synchronous element tagger so newly created highlight marks receive data-hl-color BEFORE saveP() caches innerHTML
  const origCreateElement = doc.createElement.bind(doc);
  doc.createElement = function patchedCreateElement(
    tagName: string,
    options?: ElementCreationOptions
  ) {
    const el = origCreateElement(tagName, options);
    if (taggingActive) {
      const lower = String(tagName).toLowerCase();
      if (lower === "mark" || lower === "span") {
        el.setAttribute("data-hl-color", activeColor);
      }
    }
    return el;
  } as typeof doc.createElement;

  const createSwatchStrip = (onPick: (color: TestHighlightColor) => void) => {
    const wrap = doc!.createElement("span");
    wrap.className = "nova-hl-swatches";
    wrap.setAttribute("data-nova-hl-swatches", "1");
    for (const c of COLORS) {
      const btn = doc!.createElement("button");
      btn.type = "button";
      btn.className = "nova-hl-dot";
      btn.title = `${c.label} highlight`;
      btn.setAttribute("aria-label", `${c.label} highlight`);
      btn.setAttribute("data-testid", `iframe-hl-${c.id}`);
      btn.style.backgroundColor = c.swatch;
      btn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        onPick(c.id);
      });
      wrap.appendChild(btn);
    }
    return wrap;
  };

  // Helper: trigger a native highlight button with synchronous color tagging
  const triggerNativeHighlight = (
    color: TestHighlightColor,
    nativeBtn: HTMLElement | null
  ) => {
    if (!nativeBtn) return;
    activeColor = color;
    taggingActive = true;
    try {
      nativeBtn.click();
    } finally {
      taggingActive = false;
    }
  };

  // 3A) READING HTMLs (#hlPop + #hlApply + #hlRemove)
  const hlPop = doc.getElementById("hlPop");
  const hlApply = doc.getElementById("hlApply");
  if (hlPop && hlApply) {
    const strip = createSwatchStrip((color) =>
      triggerNativeHighlight(color, hlApply)
    );
    hlPop.insertBefore(strip, hlApply);

    const syncReadingStrip = () => {
      const applyVisible = hlApply.style.display !== "none";
      strip.style.display = applyVisible ? "inline-flex" : "none";
    };
    syncReadingStrip();
    const obs = new MutationObserver(syncReadingStrip);
    obs.observe(hlApply, { attributes: true, attributeFilter: ["style"] });
    obs.observe(hlPop, { attributes: true, attributeFilter: ["class"] });

    // Also tag default Highlight button clicks with last chosen color
    hlApply.addEventListener(
      "click",
      () => {
        if (!taggingActive) {
          taggingActive = true;
          queueMicrotask(() => {
            taggingActive = false;
          });
        }
      },
      true
    );
  }

  // 3B) LISTENING HTMLs (#hlToolbar — dynamically sets innerHTML inside showTB)
  const hlToolbar = doc.getElementById("hlToolbar");
  if (hlToolbar) {
    let injecting = false;
    const enhanceListeningToolbar = () => {
      if (injecting) return;
      const nativeHlBtn = hlToolbar.querySelector(
        'button[data-a="hl"]'
      ) as HTMLElement | null;
      if (!nativeHlBtn || hlToolbar.querySelector("[data-nova-hl-swatches]")) {
        return;
      }
      injecting = true;
      try {
        const strip = createSwatchStrip((color) =>
          triggerNativeHighlight(color, nativeHlBtn)
        );
        hlToolbar.insertBefore(strip, nativeHlBtn);
      } finally {
        injecting = false;
      }
    };

    const obs = new MutationObserver(enhanceListeningToolbar);
    obs.observe(hlToolbar, {
      childList: true,
      attributes: true,
      attributeFilter: ["class"],
    });
    hlToolbar.addEventListener(
      "click",
      (e) => {
        const target = e.target as HTMLElement | null;
        if (target?.closest('button[data-a="hl"]') && !taggingActive) {
          taggingActive = true;
          queueMicrotask(() => {
            taggingActive = false;
          });
        }
      },
      true
    );
  }

  // 3C) FULL MOCK HTML (#hlPopup + #hpHighlight)
  const hlPopup = doc.getElementById("hlPopup");
  const hpHighlight = doc.getElementById("hpHighlight");
  if (hlPopup && hpHighlight) {
    const card = hlPopup.querySelector(".hl-card") || hlPopup;
    const strip = createSwatchStrip((color) =>
      triggerNativeHighlight(color, hpHighlight)
    );
    card.insertBefore(strip, hpHighlight);
    hpHighlight.addEventListener(
      "click",
      () => {
        if (!taggingActive) {
          taggingActive = true;
          queueMicrotask(() => {
            taggingActive = false;
          });
        }
      },
      true
    );
  }
}
