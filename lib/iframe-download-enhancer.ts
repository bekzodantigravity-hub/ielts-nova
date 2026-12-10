"use client";

/**
 * Generates a clean, printable Questions PDF (using jsPDF already loaded in test HTMLs)
 * and provides Audio (.mp4) download for Listening tests.
 */

function stripHtmlToText(html: string): string {
  if (!html) return "";
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n")
    .replace(/<\/td>/gi, " | ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&ndash;|&mdash;/gi, "-")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function toPdfSafe(text: string): string {
  return String(text || "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[^\x20-\x7E\n]/g, " ");
}

export function getIframeAudioUrl(win: Window | null, doc: Document | null): string | null {
  if (!win || !doc) return null;
  try {
    const w = win as unknown as {
      CONFIG?: { audio?: string };
    };
    if (w.CONFIG && typeof w.CONFIG.audio === "string" && w.CONFIG.audio.trim()) {
      return w.CONFIG.audio.trim();
    }
    const audioEl = doc.querySelector<HTMLAudioElement>("audio#audio, audio[src]");
    const src = audioEl?.getAttribute("src") || audioEl?.src || "";
    if (src && !src.startsWith("blob:")) {
      return src;
    }
  } catch {}
  return null;
}

export function downloadQuestionsPdfFromIframe(
  win: Window | null,
  doc: Document | null,
  testTitle: string
): boolean {
  if (!win || !doc) return false;
  try {
    const w = win as unknown as {
      jspdf?: { jsPDF: new (opts?: Record<string, unknown>) => any };
      PASSAGES?: Record<number | string, { title?: string; qr?: string; html?: string }>;
      QUESTIONS?: Array<Record<string, any>>;
      PARTS?: Array<Record<string, any>>;
    };

    const JsPDF = w.jspdf?.jsPDF;
    if (!JsPDF) {
      win.print();
      return true;
    }

    const pdf = new JsPDF({ unit: "pt", format: "a4" });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = 42;
    const maxW = pageW - margin * 2;
    let y = 48;

    const ensureSpace = (needed = 18) => {
      if (y + needed > pageH - 44) {
        pdf.addPage();
        y = 48;
      }
    };

    const addHeading = (text: string, size = 14) => {
      ensureSpace(size + 14);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(size);
      pdf.setTextColor(17, 24, 39);
      const lines = pdf.splitTextToSize(toPdfSafe(text), maxW);
      pdf.text(lines, margin, y);
      y += lines.length * (size * 1.25) + 6;
    };

    const addBody = (text: string, size = 10, bold = false) => {
      const safe = toPdfSafe(text);
      if (!safe.trim()) return;
      pdf.setFont("helvetica", bold ? "bold" : "normal");
      pdf.setFontSize(size);
      pdf.setTextColor(31, 41, 55);
      const lines = pdf.splitTextToSize(safe, maxW);
      for (const line of lines) {
        ensureSpace(size * 1.35);
        pdf.text(line, margin, y);
        y += size * 1.35;
      }
      y += 4;
    };

    addHeading(`IELTS Nova - ${testTitle || "Practice Test"} (Savollar)`, 16);
    addBody("Official Computer-Delivered IELTS Practice Questions", 9, false);
    y += 6;

    // 1. Reading Passages + Questions
    if (w.PASSAGES && typeof w.PASSAGES === "object") {
      const passageKeys = Object.keys(w.PASSAGES).sort((a, b) => Number(a) - Number(b));
      for (const pk of passageKeys) {
        const p = w.PASSAGES[pk];
        if (!p) continue;
        addHeading(`PASSAGE ${pk}: ${p.title || ""} (${p.qr || ""})`, 13);
        if (p.html) {
          addBody(stripHtmlToText(p.html), 9.5, false);
        }
        y += 6;
      }
    }

    if (Array.isArray(w.QUESTIONS) && w.QUESTIONS.length > 0) {
      addHeading("QUESTIONS", 13);
      for (const q of w.QUESTIONS) {
        if (q.instr) addBody(stripHtmlToText(String(q.instr)), 9.5, true);
        if (q.prompt) addBody(`${q.id || q.from || ""}. ${stripHtmlToText(String(q.prompt))}`, 10, false);
        if (q.stem) addBody(`${q.id || ""}. ${stripHtmlToText(String(q.stem))}`, 10, false);
        if (q.text) addBody(stripHtmlToText(String(q.text)), 10, false);
        if (Array.isArray(q.opts)) {
          addBody(q.opts.map((o: unknown) => stripHtmlToText(String(o))).join("   |   "), 9.5, false);
        }
        if (Array.isArray(q.items)) {
          for (const it of q.items) {
            addBody(`${it.id || ""}. ${stripHtmlToText(String(it.prompt || it.text || ""))}`, 10, false);
          }
        }
      }
    }

    // 2. Listening Parts
    if (Array.isArray(w.PARTS) && w.PARTS.length > 0) {
      for (const part of w.PARTS) {
        addHeading(`PART ${part.part || part.id || ""}: ${part.title || part.topic || ""}`, 13);
        if (Array.isArray(part.blocks)) {
          for (const blk of part.blocks) {
            if (blk.head) addBody(stripHtmlToText(String(blk.head)), 10.5, true);
            if (blk.dir) addBody(stripHtmlToText(String(blk.dir)), 9.5, false);
            if (blk.html) addBody(stripHtmlToText(String(blk.html)), 10, false);
            if (Array.isArray(blk.lines)) {
              for (const ln of blk.lines) {
                addBody(stripHtmlToText(String(ln)), 10, false);
              }
            }
            if (Array.isArray(blk.items)) {
              for (const it of blk.items) {
                const qNum = it.q || it.id || "";
                addBody(`${qNum ? qNum + ". " : ""}${stripHtmlToText(String(it.prompt || it.text || it.label || ""))}`, 10, false);
                if (Array.isArray(it.opts)) {
                  addBody("   " + it.opts.map((o: unknown) => stripHtmlToText(String(o))).join("  |  "), 9.5, false);
                }
              }
            }
          }
        }
        y += 6;
      }
    }

    const safeName = (testTitle || "ielts-nova-test")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    pdf.save(`${safeName}-savollar.pdf`);
    return true;
  } catch (err) {
    console.error("Questions PDF error:", err);
    return false;
  }
}

export async function downloadAudioAsMp4(
  audioUrl: string,
  testTitle: string
): Promise<boolean> {
  if (!audioUrl) return false;
  const safeName = (testTitle || "ielts-nova-listening")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const fileName = `${safeName}-audio.mp4`;
  const proxyUrl = `/api/audio-proxy?url=${encodeURIComponent(audioUrl)}`;

  try {
    const res = await fetch(proxyUrl);
    if (!res.ok) throw new Error("Proxy failed");
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);
    return true;
  } catch {
    // Fallback: direct link download
    const a = document.createElement("a");
    a.href = proxyUrl;
    a.download = fileName;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  }
}
