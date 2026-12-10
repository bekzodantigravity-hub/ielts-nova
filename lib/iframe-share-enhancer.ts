"use client";

import { buildTelegramShareUrl, copyTextSafely } from "@/components/test-share-bar";
import {
  downloadAudioAsMp4,
  downloadQuestionsPdfFromIframe,
  getIframeAudioUrl,
} from "@/lib/iframe-download-enhancer";

const SHARE_CSS = `
.nova-share-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 16px;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid var(--border, #d7dce5);
  background: var(--surface-alt, #f5f7fa);
}
.nova-share-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 180px;
  flex: 1;
}
.nova-share-title {
  font-size: 12.5px;
  font-weight: 800;
  color: var(--text, #111827);
}
.nova-share-url {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  color: var(--muted, #667085);
  word-break: break-all;
}
.nova-share-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.nova-share-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 13px;
  border-radius: 8px;
  border: 1px solid var(--border, #d7dce5);
  background: var(--surface, #ffffff);
  color: var(--text, #111827);
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  text-decoration: none;
  transition: transform 0.12s ease, border-color 0.12s ease, background 0.12s ease;
}
.nova-share-btn:hover {
  border-color: var(--accent, #059669);
}
.nova-share-btn.copied {
  border-color: #10b981;
  background: rgba(16, 185, 129, 0.12);
  color: #059669;
}
.nova-share-btn.tg {
  background: #229ED9;
  border-color: #229ED9;
  color: #ffffff;
}
.nova-share-btn.tg:hover {
  background: #1b8ec4;
  border-color: #1b8ec4;
}
`;

function createShareBarElement(
  win: Window | null,
  doc: Document,
  shareUrl: string,
  testTitle: string,
  bandScore?: number | null
): HTMLElement {
  const bar = doc.createElement("div");
  bar.className = "nova-share-bar";
  bar.setAttribute("data-nova-share-bar", "1");

  const meta = doc.createElement("div");
  meta.className = "nova-share-meta";

  const heading = doc.createElement("span");
  heading.className = "nova-share-title";
  heading.textContent =
    bandScore != null
      ? "Test linki va natijani ulashish"
      : "Ushbu test linkini Telegramda ulashish";

  const urlSpan = doc.createElement("span");
  urlSpan.className = "nova-share-url";
  urlSpan.textContent = shareUrl;

  meta.appendChild(heading);
  meta.appendChild(urlSpan);

  const actions = doc.createElement("div");
  actions.className = "nova-share-actions";

  const copyBtn = doc.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "nova-share-btn";
  copyBtn.setAttribute("data-testid", "iframe-copy-link-btn");
  copyBtn.textContent = "Linkni nusxalash";
  copyBtn.addEventListener("click", async () => {
    const ok = await copyTextSafely(shareUrl);
    if (ok) {
      copyBtn.classList.add("copied");
      copyBtn.textContent = "Nusxalandi ✓";
      window.setTimeout(() => {
        copyBtn.classList.remove("copied");
        copyBtn.textContent = "Linkni nusxalash";
      }, 2000);
    }
  });

  const tgLink = doc.createElement("a");
  tgLink.href = buildTelegramShareUrl(shareUrl, testTitle, bandScore);
  tgLink.target = "_blank";
  tgLink.rel = "noopener noreferrer";
  tgLink.className = "nova-share-btn tg";
  tgLink.setAttribute("data-testid", "iframe-share-telegram-btn");
  tgLink.textContent = "Telegramda jo'natish";

  actions.appendChild(copyBtn);
  actions.appendChild(tgLink);

  // Questions PDF button (all Reading & Listening tests)
  const pdfBtn = doc.createElement("button");
  pdfBtn.type = "button";
  pdfBtn.className = "nova-share-btn";
  pdfBtn.setAttribute("data-testid", "iframe-download-questions-pdf-btn");
  pdfBtn.textContent = "Savollar PDF";
  pdfBtn.addEventListener("click", () => {
    pdfBtn.textContent = "Tayyorlanmoqda...";
    const ok = downloadQuestionsPdfFromIframe(win, doc, testTitle);
    pdfBtn.textContent = ok ? "PDF yuklandi ✓" : "Savollar PDF";
    window.setTimeout(() => {
      pdfBtn.textContent = "Savollar PDF";
    }, 2200);
  });
  actions.appendChild(pdfBtn);

  // Audio (MP4) download button (Listening tests)
  const audioUrl = getIframeAudioUrl(win, doc);
  if (audioUrl) {
    const audioBtn = doc.createElement("button");
    audioBtn.type = "button";
    audioBtn.className = "nova-share-btn";
    audioBtn.setAttribute("data-testid", "iframe-download-audio-mp4-btn");
    audioBtn.textContent = "Audio (MP4)";
    audioBtn.addEventListener("click", async () => {
      audioBtn.textContent = "Yuklanmoqda...";
      await downloadAudioAsMp4(audioUrl, testTitle);
      audioBtn.textContent = "MP4 yuklandi ✓";
      window.setTimeout(() => {
        audioBtn.textContent = "Audio (MP4)";
      }, 2200);
    });
    actions.appendChild(audioBtn);
  }

  bar.appendChild(meta);
  bar.appendChild(actions);

  return bar;
}

/**
 * Injects Copy Link & Telegram Share buttons onto:
 * 1) Built-in test landing screen (#screen-landing .card) BEFORE starting
 * 2) Built-in test results screen (#resultsContent / #screen-results) AFTER submitting
 * 3) Full Mock #home screen BEFORE starting
 */
export function enhanceIframeShareButtons(
  iframe: HTMLIFrameElement | null,
  testTitle: string
): void {
  if (!iframe) return;
  try {
    const doc = iframe.contentDocument;
    const win = iframe.contentWindow;
    if (!doc || !doc.head) return;

    const shareUrl =
      typeof window !== "undefined" && window.location?.href
        ? window.location.href
        : "https://ielts-nova-omega.vercel.app";

    if (!doc.getElementById("nova-share-bar-style")) {
      const style = doc.createElement("style");
      style.id = "nova-share-bar-style";
      style.textContent = SHARE_CSS;
      doc.head.appendChild(style);
    }

    // 1. Built-in Reading & Listening landing screen
    const landingCard = doc.querySelector<HTMLElement>("#screen-landing .card");
    if (landingCard && !landingCard.querySelector('[data-nova-share-bar="1"]')) {
      const infoGrid = landingCard.querySelector(".info-grid");
      const bar = createShareBarElement(win, doc, shareUrl, testTitle);
      if (infoGrid) {
        landingCard.insertBefore(bar, infoGrid);
      } else {
        landingCard.appendChild(bar);
      }
    }

    // 2. Full Mock #home screen
    const fullMockHome = doc.querySelector<HTMLElement>("#home .home-inner");
    if (
      fullMockHome &&
      !fullMockHome.querySelector('[data-nova-share-bar="1"]')
    ) {
      const bar = createShareBarElement(win, doc, shareUrl, testTitle);
      fullMockHome.appendChild(bar);
    }

    // 3. Built-in results screen (#resultsContent) — observe when results populate
    const resultsContent = doc.getElementById("resultsContent");
    if (resultsContent && !resultsContent.dataset.novaShareObserved) {
      resultsContent.dataset.novaShareObserved = "1";
      const injectIntoResults = () => {
        if (
          resultsContent.children.length > 0 &&
          !resultsContent.querySelector('[data-nova-share-bar="1"]')
        ) {
          const bandText =
            resultsContent.querySelector(".band-card .band")?.textContent || "";
          const parsedBand = parseFloat(bandText);
          const bar = createShareBarElement(
            win,
            doc,
            shareUrl,
            testTitle,
            Number.isFinite(parsedBand) ? parsedBand : null
          );
          resultsContent.insertBefore(bar, resultsContent.firstChild);
        }
      };
      injectIntoResults();
      const observer = new MutationObserver(() => injectIntoResults());
      observer.observe(resultsContent, { childList: true });
    }
  } catch {
    // Ignore cross-origin or detached iframe errors safely
  }
}
