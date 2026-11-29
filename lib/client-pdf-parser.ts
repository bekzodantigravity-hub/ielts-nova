"use client";

import { fileToBase64, uploadAdminMediaFile } from "./client-upload";
import type {
  ExamAnswerItem,
  ListeningPartData,
  ReadingPassageData,
} from "./exam-types";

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
      throw new Error("PDF fayl hajmi juda katta (4.5 MB dan yuqori).");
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

async function uploadPdfForGemini(
  pdfFile: File,
  onProgress?: (msg: string) => void
): Promise<{ fileUri?: string; pdfBase64?: string }> {
  onProgress?.("PDF AI serveriga yuklanmoqda...");

  // Direct multipart upload to /api/admin/gemini-file (no base64 +33% bloat, up to 3.9 MB)
  if (pdfFile.size <= 3.9 * 1024 * 1024) {
    try {
      const fd = new FormData();
      fd.append("file", pdfFile, pdfFile.name);
      const res = await fetch("/api/admin/gemini-file", {
        method: "POST",
        credentials: "same-origin",
        body: fd,
      });
      const data = await safeParseNdjsonOrJson<{
        ok?: boolean;
        fileUri?: string;
        error?: string;
      }>(res);
      if (data.ok && data.fileUri) {
        return { fileUri: data.fileUri };
      }
    } catch {
      // Fall back to base64 if <= 3 MB
      if (pdfFile.size <= 3.0 * 1024 * 1024) {
        return { pdfBase64: await fileToBase64(pdfFile) };
      }
      throw new Error("PDF ni yuklashda xatolik yuz berdi. Qayta urinib ko'ring.");
    }
  }

  // Large PDF (> 3.9 MB): chunked upload first, then push to Gemini Files API
  const uploaded = await uploadAdminMediaFile(pdfFile, (pct) => {
    onProgress?.(`Katta PDF yuklanmoqda (${pct}%)...`);
  });
  const res = await fetch("/api/admin/gemini-file", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ mediaId: uploaded.id, cleanupMedia: true }),
  });
  const data = await safeParseNdjsonOrJson<{
    ok?: boolean;
    fileUri?: string;
    error?: string;
  }>(res);
  if (!data.ok || !data.fileUri) {
    throw new Error(data.error || "Katta PDF ni AI serveriga yuklab bo'lmadi.");
  }
  return { fileUri: data.fileUri };
}

async function fetchPartWithRetry<T>(
  payload: Record<string, unknown>,
  retries = 1
): Promise<T> {
  let lastErr: unknown = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch("/api/admin/parse-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ ...payload, stream: true }),
      });
      return await safeParseNdjsonOrJson<T>(res);
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 800));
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
  const docRef = await uploadPdfForGemini(pdfFile, onProgress);

  let doneCount = 0;
  onProgress?.("Listening Part 1–4 parallel tahlil qilinmoqda (0/4)...");

  const partNums = [1, 2, 3, 4] as const;
  const partResults = await Promise.all(
    partNums.map(async (partNumber) => {
      const res = await fetchPartWithRetry<{
        ok?: boolean;
        title?: string;
        part?: ListeningPartData;
        listeningParts?: ListeningPartData[];
        answerKey?: ExamAnswerItem[];
      }>(
        {
          mode: "listening",
          partNumber,
          fileUri: docRef.fileUri,
          pdfBase64: docRef.pdfBase64,
          mimeType: pdfFile.type || "application/pdf",
          audioUrls,
        },
        1
      );
      doneCount += 1;
      onProgress?.(
        `Listening Part 1–4 tahlil qilinmoqda (${doneCount}/4 qism tayyor)...`
      );
      return res;
    })
  );

  const parts: ListeningPartData[] = [];
  const answerMap = new Map<number, ExamAnswerItem>();
  let detectedTitle = "";

  for (let i = 0; i < partResults.length; i++) {
    const r = partResults[i];
    if (!detectedTitle && r.title) detectedTitle = r.title;
    const pObj = r.part || r.listeningParts?.[0];
    if (pObj) {
      parts.push({
        ...pObj,
        part: i + 1,
        audioUrl:
          audioUrls.length === 1
            ? i === 0
              ? audioUrls[0]
              : ""
            : audioUrls[i] || "",
      });
    }
    for (const a of r.answerKey || []) {
      answerMap.set(a.number, { ...a, part: i + 1, partLabel: `Part ${i + 1}` });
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
  const docRef = await uploadPdfForGemini(pdfFile, onProgress);

  let doneCount = 0;
  onProgress?.("Reading Passage 1–3 parallel tahlil qilinmoqda (0/3)...");

  const passageNums = [1, 2, 3] as const;
  const passageResults = await Promise.all(
    passageNums.map(async (passageNumber) => {
      const res = await fetchPartWithRetry<{
        ok?: boolean;
        title?: string;
        passage?: ReadingPassageData;
        readingPassages?: ReadingPassageData[];
        answerKey?: ExamAnswerItem[];
      }>(
        {
          mode: "reading",
          passageNumber,
          fileUri: docRef.fileUri,
          pdfBase64: docRef.pdfBase64,
          mimeType: pdfFile.type || "application/pdf",
        },
        1
      );
      doneCount += 1;
      onProgress?.(
        `Reading Passage 1–3 tahlil qilinmoqda (${doneCount}/3 passage tayyor)...`
      );
      return res;
    })
  );

  const passages: ReadingPassageData[] = [];
  const answerMap = new Map<number, ExamAnswerItem>();
  let detectedTitle = "";

  for (let i = 0; i < passageResults.length; i++) {
    const r = passageResults[i];
    if (!detectedTitle && r.title) detectedTitle = r.title;
    const pObj = r.passage || r.readingPassages?.[0];
    if (pObj) {
      passages.push({ ...pObj, passage: i + 1 });
    }
    for (const a of r.answerKey || []) {
      answerMap.set(a.number, {
        ...a,
        part: i + 1,
        partLabel: `Passage ${i + 1}`,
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
