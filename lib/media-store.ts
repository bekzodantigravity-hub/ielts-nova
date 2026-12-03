import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  cloudDeleteBinary,
  cloudDeleteMany,
  cloudListPrefix,
  cloudReadBinary,
  cloudReadJson,
  cloudWriteBinary,
  cloudWriteJson,
  hasVercelBlob,
} from "./cloud-store";

export interface StoredMediaMeta {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  createdAt: string;
}

const MEDIA_ROOT = process.env.VERCEL
  ? path.join(os.tmpdir(), "ielts-nova-media")
  : path.join(process.cwd(), ".data", "media");

const CHUNKS_ROOT = path.join(MEDIA_ROOT, "_chunks");

function ensureDirs() {
  if (!fs.existsSync(MEDIA_ROOT)) {
    fs.mkdirSync(MEDIA_ROOT, { recursive: true });
  }
  if (!fs.existsSync(CHUNKS_ROOT)) {
    fs.mkdirSync(CHUNKS_ROOT, { recursive: true });
  }
}

export function sanitizeMediaId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
}

export function inferAudioOrMediaMime(filename: string, provided?: string): string {
  if (provided && provided.trim() && provided !== "application/octet-stream") {
    return provided.trim();
  }
  const ext = path.extname(filename || "").toLowerCase();
  switch (ext) {
    case ".mp3":
      return "audio/mpeg";
    case ".wav":
      return "audio/wav";
    case ".m4a":
    case ".mp4":
      return "audio/mp4";
    case ".ogg":
    case ".oga":
    case ".opus":
      return "audio/ogg";
    case ".aac":
      return "audio/aac";
    case ".flac":
      return "audio/flac";
    case ".webm":
      return "audio/webm";
    case ".wma":
      return "audio/x-ms-wma";
    case ".amr":
      return "audio/amr";
    case ".pdf":
      return "application/pdf";
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".webp":
      return "image/webp";
    case ".svg":
      return "image/svg+xml";
    default:
      return "application/octet-stream";
  }
}

export function getMediaPaths(id: string): { dataPath: string; metaPath: string } {
  const safeId = sanitizeMediaId(id);
  return {
    dataPath: path.join(MEDIA_ROOT, `${safeId}.bin`),
    metaPath: path.join(MEDIA_ROOT, `${safeId}.json`),
  };
}

export function saveMediaChunk(input: {
  uploadId: string;
  chunkIndex: number;
  totalChunks: number;
  buffer: Buffer;
  filename: string;
  mimeType?: string;
}): { done: boolean; meta?: StoredMediaMeta } {
  ensureDirs();
  const safeUploadId = sanitizeMediaId(input.uploadId);
  if (!safeUploadId) {
    throw new Error("Invalid uploadId");
  }

  const chunkDir = path.join(CHUNKS_ROOT, safeUploadId);
  if (!fs.existsSync(chunkDir)) {
    fs.mkdirSync(chunkDir, { recursive: true });
  }

  const chunkFile = path.join(chunkDir, `chunk_${String(input.chunkIndex).padStart(5, "0")}`);
  fs.writeFileSync(chunkFile, input.buffer);

  // Check if all chunks exist
  for (let i = 0; i < input.totalChunks; i++) {
    const f = path.join(chunkDir, `chunk_${String(i).padStart(5, "0")}`);
    if (!fs.existsSync(f)) {
      return { done: false };
    }
  }

  // Reassemble complete file
  const buffers: Buffer[] = [];
  for (let i = 0; i < input.totalChunks; i++) {
    const f = path.join(chunkDir, `chunk_${String(i).padStart(5, "0")}`);
    buffers.push(fs.readFileSync(f));
  }
  const combined = Buffer.concat(buffers);

  const { dataPath, metaPath } = getMediaPaths(safeUploadId);
  fs.writeFileSync(dataPath, combined);

  const meta: StoredMediaMeta = {
    id: safeUploadId,
    filename: input.filename || `${safeUploadId}.bin`,
    mimeType: inferAudioOrMediaMime(input.filename, input.mimeType),
    size: combined.length,
    createdAt: new Date().toISOString(),
  };
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), "utf8");

  // Clean up temporary chunks directory
  try {
    fs.rmSync(chunkDir, { recursive: true, force: true });
  } catch {}

  return { done: true, meta };
}

export async function saveMediaChunkAsync(input: {
  uploadId: string;
  chunkIndex: number;
  totalChunks: number;
  buffer: Buffer;
  filename: string;
  mimeType?: string;
}): Promise<{ done: boolean; meta?: StoredMediaMeta }> {
  const safeUploadId = sanitizeMediaId(input.uploadId);
  if (!safeUploadId) {
    throw new Error("Invalid uploadId");
  }

  if (!hasVercelBlob()) {
    return saveMediaChunk(input);
  }

  const chunkPrefix = `ielts-nova-chunks/${safeUploadId}/`;
  const chunkPath = `${chunkPrefix}chunk_${String(input.chunkIndex).padStart(5, "0")}.bin`;

  const wrote = await cloudWriteBinary(
    chunkPath,
    input.buffer,
    "application/octet-stream"
  );
  if (!wrote) {
    throw new Error("Audio/PDF bo'lagini bulutga saqlab bo'lmadi.");
  }

  const existingPaths = new Set(await cloudListPrefix(chunkPrefix));
  const expectedPaths: string[] = [];
  for (let i = 0; i < input.totalChunks; i++) {
    const p = `${chunkPrefix}chunk_${String(i).padStart(5, "0")}.bin`;
    expectedPaths.push(p);
    if (!existingPaths.has(p)) {
      return { done: false };
    }
  }

  // All chunks are present in Vercel Blob — download and reassemble in order
  const downloaded = await Promise.all(
    expectedPaths.map((p) => cloudReadBinary(p))
  );
  if (downloaded.some((d) => !d)) {
    return { done: false };
  }

  const combined = Buffer.concat(downloaded.map((d) => d!.buffer));
  const meta: StoredMediaMeta = {
    id: safeUploadId,
    filename: input.filename || `${safeUploadId}.bin`,
    mimeType: inferAudioOrMediaMime(input.filename, input.mimeType),
    size: combined.length,
    createdAt: new Date().toISOString(),
  };

  await persistMediaToCloud(meta, combined);

  // Warm local cache best-effort
  try {
    ensureDirs();
    const { dataPath, metaPath } = getMediaPaths(safeUploadId);
    fs.writeFileSync(dataPath, combined);
    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), "utf8");
  } catch {}

  // Clean up temporary chunks in background
  void cloudDeleteMany(expectedPaths);

  return { done: true, meta };
}

export function saveCompleteMedia(input: {
  id?: string;
  buffer: Buffer;
  filename: string;
  mimeType?: string;
}): StoredMediaMeta {
  ensureDirs();
  const id = sanitizeMediaId(
    input.id || `med_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
  );
  const { dataPath, metaPath } = getMediaPaths(id);
  fs.writeFileSync(dataPath, input.buffer);
  const meta: StoredMediaMeta = {
    id,
    filename: input.filename || `${id}.bin`,
    mimeType: inferAudioOrMediaMime(input.filename, input.mimeType),
    size: input.buffer.length,
    createdAt: new Date().toISOString(),
  };
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), "utf8");
  return meta;
}

export function readStoredMedia(
  id: string
): { meta: StoredMediaMeta; buffer: Buffer } | null {
  ensureDirs();
  const safeId = sanitizeMediaId(id);
  if (!safeId) return null;
  const { dataPath, metaPath } = getMediaPaths(safeId);
  if (!fs.existsSync(dataPath) || !fs.existsSync(metaPath)) return null;
  try {
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf8")) as StoredMediaMeta;
    const buffer = fs.readFileSync(dataPath);
    return { meta, buffer };
  } catch {
    return null;
  }
}

export async function persistMediaToCloud(
  meta: StoredMediaMeta,
  buffer: Buffer
): Promise<void> {
  if (!hasVercelBlob()) return;
  const safeId = sanitizeMediaId(meta.id);
  if (!safeId) return;
  await Promise.all([
    cloudWriteBinary(`ielts-nova-media/${safeId}.bin`, buffer, meta.mimeType),
    cloudWriteJson(`media-meta-${safeId}`, meta),
  ]);
}

export async function readStoredMediaAsync(
  id: string
): Promise<{ meta: StoredMediaMeta; buffer: Buffer } | null> {
  const local = readStoredMedia(id);
  if (local) return local;
  if (!hasVercelBlob()) return null;

  const safeId = sanitizeMediaId(id);
  if (!safeId) return null;
  const [bin, meta] = await Promise.all([
    cloudReadBinary(`ielts-nova-media/${safeId}.bin`),
    cloudReadJson<StoredMediaMeta>(`media-meta-${safeId}`),
  ]);
  if (!bin) return null;

  const resolvedMeta: StoredMediaMeta = meta || {
    id: safeId,
    filename: `${safeId}.bin`,
    mimeType: bin.contentType || "application/octet-stream",
    size: bin.buffer.length,
    createdAt: new Date().toISOString(),
  };

  // Warm local cache
  try {
    ensureDirs();
    const { dataPath, metaPath } = getMediaPaths(safeId);
    fs.writeFileSync(dataPath, bin.buffer);
    fs.writeFileSync(metaPath, JSON.stringify(resolvedMeta, null, 2), "utf8");
  } catch {}

  return { meta: resolvedMeta, buffer: bin.buffer };
}

export function deleteStoredMedia(id: string): void {
  const safeId = sanitizeMediaId(id);
  if (!safeId) return;
  const { dataPath, metaPath } = getMediaPaths(safeId);
  try {
    if (fs.existsSync(dataPath)) fs.unlinkSync(dataPath);
  } catch {}
  try {
    if (fs.existsSync(metaPath)) fs.unlinkSync(metaPath);
  } catch {}
  if (hasVercelBlob()) {
    void cloudDeleteBinary(`ielts-nova-media/${safeId}.bin`);
  }
}
