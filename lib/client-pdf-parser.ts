"use client";

import { PDFDocument } from "pdf-lib";
import type {
  ExamAnswerItem,
  ListeningPartData,
  ReadingPassageData,
} from "./exam-types";

// Keep raw multipart upload comfortably below Vercel's 4.5 MB serverless body limit
const DIRECT_PDF_LIMIT_BYTES = 3.8 * 1024 * 1024;

async function safeParseNdjsonOrJson<T>(res: Response): Promise<T> {
  const rawText = await res.text();
  const contentType = (res.headers.get("content-type") || "").toLowerCase();

  if (contentType.includes("application/x-ndjson")) {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    for (let i = lines.length - 1; i >= 0; i--) {
      try {
        const msg = JSON.parse(lines[i]) as {
          type?: string;
          data?: T;
          error?: string;
        };
        if (msg.type === "result" && msg.data) {
          return msg.data;
        }
        if (msg.type === "error") {
          throw new Error(msg.error || "PDF tahlilida xatolik yuz berdi.");
        }
      } catch (err) {
        if (err instanceof Error && !err.message.includes("JSON")) {
          throw err;
        }
      }
    }
    throw new Error("Serverdan to'liq natija kelmadi. Qayta urinib ko'ring.");
  }

  let parsed: (T & { error?: string }) | null = null;
  try {
    parsed = JSON.parse(rawText) as T & { error?: string };
  } catch {
    if (res.status === 504 || rawText.includes("FUNCTION_INVOCATION_TIMEOUT")) {
      throw new Error(
        "Server kutish vaqti tugadi. Qayta bosib ko'ring — har bir qism alohida tezkor o'qiladi."
      );
    }
    if (res.status === 413) {
      throw new Error("PDF qismi hajmi limitdan oshdi. Qayta urinib ko'ring.");
    }
    throw new Error(`Server xatosi (${res.status}). Qayta urinib ko'ring.`);
  }

  if (!res.ok) {
    throw new Error(
      parsed?.error || `Server xatosi (${res.status}). Qayta urinib ko'ring.`
    );
  }
  return parsed;
}

/**
 * For PDFs larger than 3.8 MB (Vercel's 4.5 MB request body limit),
 * slices ONLY the overlapping page window for the requested Part/Passage
 * PLUS the last 1-2 Answer Key pages right in the browser using pdf-lib.
 */
async function preparePdfSliceForChunk(
  pdfFile: File,
  chunkIndex: number,
  totalChunks: number
): Promise<Blob> {
  if (pdfFile.size <= DIRECT_PDF_LIMIT_BYTES) {
    return pdfFile;
  }

  try {
    const bytes = await pdfFile.arrayBuffer();
    const srcDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const pageCount = srcDoc.getPageCount();
    if (pageCount <= 2) {
      return pdfFile;
    }

    // Reserve last page for potential Answer Key while dividing content pages with 1-page overlap
    const contentPages = Math.max(1, pageCount - 1);
    const startIdx = Math.max(
      0,
      Math.floor((chunkIndex / totalChunks) * contentPages) - 1
    );
    const endIdx = Math.min(
      pageCount - 1,
      Math.ceil(((chunkIndex + 1) / totalChunks) * contentPages)
    );

    const pageSet = new Set<number>();
    for (let i = startIdx; i <= endIdx; i++) {
      pageSet.add(i);
    }
    // Always include the last page so Answer Keys at the back of the PDF are captured
    pageSet.add(pageCount - 1);

    let sortedIndices = Array.from(pageSet).sort((a, b) => a - b);

    // Build sliced PDF; if still > 3.8 MB, trim overlap gently until it fits
    for (let attempt = 0; attempt < 3; attempt++) {
      const subDoc = await PDFDocument.create();
      const copied = await subDoc.copyPages(srcDoc, sortedIndices);
      for (const page of copied) {
        subDoc.addPage(page);
      }
      const outBytes = await subDoc.save();
      if (outBytes.byteLength <= DIRECT_PDF_LIMIT_BYTES || sortedIndices.length <= 2) {
        const copy = new Uint8Array(outBytes.byteLength);
        copy.set(outBytes);
        return new Blob([copy.buffer], { type: "application/pdf" });
      }
      // Shrink window slightly around target chunk center while keeping last page
      const center = Math.floor(((chunkIndex + 0.5) / totalChunks) * contentPages);
      sortedIndices = sortedIndices
        .filter((idx, _, arr) => {
          if (idx === pageCount - 1) return true;
          return Math.abs(idx - center) <= Math.max(1, Math.floor(arr.length / 2) - 1);
        })
        .sort((a, b) => a - b);
    }
  } catch {
    // Fall back to original file if pdf-lib cannot parse a weird PDF
  }

  return pdfFile;
}

async function fetchPartFormDataWithRetry<T>(
  pdfBlob: Blob,
  fileName: string,
  fields: Record<string, string>,
  retries = 1
): Promise<T> {
  let lastErr: unknown = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const fd = new FormData();
      fd.append("file", pdfBlob, fileName);
      fd.append("stream", "true");
      for (const [k, v] of Object.entries(fields)) {
        fd.append(k, v);
      }

      const res = await fetch("/api/admin/parse-pdf", {
        method: "POST",
        credentials: "same-origin",
        body: fd,
      });
      return await safeParseNdjsonOrJson<T>(res);
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 1200));
      }
    }
  }
  throw lastErr instanceof Error
    ? lastErr
    : new Error("PDF qismini o'qib bo'lmadi.");
}

export async function parseListeningPdfInParallel(
  pdfFile: File,
  audioUrls: string[],
  onProgress?: (msg: string) => void
): Promise<{
  title: string;
  listeningParts: ListeningPartData[];
  answerKey: ExamAnswerItem[];
}> {
  const parts: ListeningPartData[] = [];
  const answerMap = new Map<number, ExamAnswerItem>();
  let detectedTitle = "";

  // Sequential per-part extraction avoids Gemini burst 429 limits AND keeps every HTTP request ~10-18s (never 504!)
  for (let i = 0; i < 4; i++) {
    const partNumber = i + 1;
    onProgress?.(
      `Listening Part ${partNumber}/4 CDI formatga o'tkazilmoqda...`
    );

    const pdfSlice = await preparePdfSliceForChunk(pdfFile, i, 4);
    const res = await fetchPartFormDataWithRetry<{
      ok?: boolean;
      title?: string;
      part?: ListeningPartData;
      listeningParts?: ListeningPartData[];
      answerKey?: ExamAnswerItem[];
    }>(
      pdfSlice,
      pdfFile.name,
      {
        mode: "listening",
        partNumber: String(partNumber),
        mimeType: pdfFile.type || "application/pdf",
        audioUrls: JSON.stringify(audioUrls),
      },
      1
    );

    if (!detectedTitle && res.title) detectedTitle = res.title;
    const pObj = res.part || res.listeningParts?.[0];
    if (pObj) {
      parts.push({
        ...pObj,
        part: partNumber,
        audioUrl:
          audioUrls.length === 1
            ? partNumber === 1
              ? audioUrls[0]
              : ""
            : audioUrls[i] || "",
      });
    }
    for (const a of res.answerKey || []) {
      answerMap.set(a.number, {
        ...a,
        part: partNumber,
        partLabel: `Part ${partNumber}`,
      });
    }
  }

  const answerKey: ExamAnswerItem[] = [];
  for (let n = 1; n <= 40; n++) {
    const existing = answerMap.get(n);
    const p = n <= 10 ? 1 : n <= 20 ? 2 : n <= 30 ? 3 : 4;
    answerKey.push(
      existing || {
        number: n,
        part: p,
        partLabel: `Part ${p}`,
        questionType: "Completion",
        accepted: [],
        displayAnswer: "",
      }
    );
  }

  return {
    title: detectedTitle || pdfFile.name.replace(/\.pdf$/i, ""),
    listeningParts: parts,
    answerKey,
  };
}

export async function parseReadingPdfInParallel(
  pdfFile: File,
  onProgress?: (msg: string) => void
): Promise<{
  title: string;
  readingPassages: ReadingPassageData[];
  answerKey: ExamAnswerItem[];
}> {
  const passages: ReadingPassageData[] = [];
  const answerMap = new Map<number, ExamAnswerItem>();
  let detectedTitle = "";

  // Sequential per-passage extraction avoids Gemini burst 429 limits AND keeps every HTTP request fast!
  for (let i = 0; i < 3; i++) {
    const passageNumber = i + 1;
    onProgress?.(
      `Reading Passage ${passageNumber}/3 CDI formatga o'tkazilmoqda...`
    );

    const pdfSlice = await preparePdfSliceForChunk(pdfFile, i, 3);
    const res = await fetchPartFormDataWithRetry<{
      ok?: boolean;
      title?: string;
      passage?: ReadingPassageData;
      readingPassages?: ReadingPassageData[];
      answerKey?: ExamAnswerItem[];
    }>(
      pdfSlice,
      pdfFile.name,
      {
        mode: "reading",
        passageNumber: String(passageNumber),
        mimeType: pdfFile.type || "application/pdf",
      },
      1
    );

    if (!detectedTitle && res.title) detectedTitle = res.title;
    const pObj = res.passage || res.readingPassages?.[0];
    if (pObj) {
      passages.push({ ...pObj, passage: passageNumber });
    }
    for (const a of res.answerKey || []) {
      answerMap.set(a.number, {
        ...a,
        part: passageNumber,
        partLabel: `Passage ${passageNumber}`,
      });
    }
  }

  const answerKey: ExamAnswerItem[] = [];
  for (let n = 1; n <= 40; n++) {
    const existing = answerMap.get(n);
    const p = n <= 13 ? 1 : n <= 26 ? 2 : 3;
    answerKey.push(
      existing || {
        number: n,
        part: p,
        partLabel: `Passage ${p}`,
        questionType: "Completion",
        accepted: [],
        displayAnswer: "",
      }
    );
  }

  return {
    title: detectedTitle || pdfFile.name.replace(/\.pdf$/i, ""),
    readingPassages: passages,
    answerKey,
  };
}
