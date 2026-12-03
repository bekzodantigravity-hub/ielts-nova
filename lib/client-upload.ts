"use client";

import { cacheUploadedMediaLocally } from "./local-media-cache";

export interface UploadedMediaResult {
  id: string;
  url: string;
  filename: string;
  mimeType: string;
  size: number;
}

// Keep chunks safely below Vercel's 4.5 MB serverless body limit (3 MB raw)
const CHUNK_SIZE_BYTES = 3 * 1024 * 1024;

export async function uploadAdminMediaFile(
  file: File,
  onProgress?: (pct: number) => void
): Promise<UploadedMediaResult> {
  const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE_BYTES));
  const uploadId = `med_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  let finalResult: UploadedMediaResult | null = null;

  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
    const start = chunkIndex * CHUNK_SIZE_BYTES;
    const end = Math.min(file.size, start + CHUNK_SIZE_BYTES);
    const slice = file.slice(start, end);

    let data: {
      ok?: boolean;
      done?: boolean;
      media?: UploadedMediaResult;
      error?: string;
    } = {};
    let okRes = false;

    for (let attempt = 0; attempt < 2; attempt++) {
      const formData = new FormData();
      formData.append("file", slice, file.name);
      formData.append("uploadId", uploadId);
      formData.append("chunkIndex", String(chunkIndex));
      formData.append("totalChunks", String(totalChunks));
      formData.append("filename", file.name);
      formData.append("mimeType", file.type || "");

      try {
        const res = await fetch("/api/admin/media", {
          method: "POST",
          credentials: "same-origin",
          body: formData,
        });
        data = (await res.json().catch(() => ({}))) as typeof data;
        if (res.ok && data.ok) {
          okRes = true;
          break;
        }
        if (attempt === 1) {
          throw new Error(data.error || "Faylni yuklashda xatolik yuz berdi.");
        }
      } catch (err) {
        if (attempt === 1) {
          throw err instanceof Error
            ? err
            : new Error("Faylni yuklashda xatolik yuz berdi.");
        }
        await new Promise((r) => setTimeout(r, 600));
      }
    }

    if (!okRes) {
      throw new Error(data.error || "Faylni yuklashda xatolik yuz berdi.");
    }

    if (onProgress) {
      onProgress(Math.round(((chunkIndex + 1) / totalChunks) * 100));
    }

    if (data.done && data.media) {
      finalResult = data.media;
    }
  }

  if (!finalResult) {
    throw new Error("Yuklash yakunlanmadi. Qayta urinib ko'ring.");
  }

  // Keep a local IndexedDB backup so uploaded audio/images remain playable even across serverless /tmp recycles
  void cacheUploadedMediaLocally(finalResult.url, file).catch(() => {});

  return finalResult;
}

export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const str = String(reader.result || "");
      const idx = str.indexOf(",");
      resolve(idx >= 0 ? str.slice(idx + 1) : str);
    };
    reader.onerror = () => reject(new Error("Faylni o'qib bo'lmadi."));
    reader.readAsDataURL(file);
  });
}
