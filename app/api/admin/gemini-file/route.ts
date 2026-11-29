import { type NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE_NAME,
  verifyAdminToken,
} from "@/lib/auth-token";
import { deleteStoredMedia, readStoredMedia } from "@/lib/media-store";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function requireAdmin(req: NextRequest) {
  const token = req.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  return verifyAdminToken(token);
}

async function uploadBufferToGeminiFiles(
  buffer: Buffer,
  mimeType: string,
  displayName: string,
  apiKey: string
): Promise<string> {
  // Step 1: Initiate Gemini resumable upload session
  const initRes = await fetch(
    `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: {
        "X-Goog-Upload-Protocol": "resumable",
        "X-Goog-Upload-Command": "start",
        "X-Goog-Upload-Header-Content-Length": String(buffer.length),
        "X-Goog-Upload-Header-Content-Type": mimeType,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ file: { display_name: displayName } }),
    }
  );

  const uploadUrl = initRes.headers.get("x-goog-upload-url");
  if (!initRes.ok || !uploadUrl) {
    const errText = await initRes.text().catch(() => "");
    throw new Error(`Gemini upload init failed (${initRes.status}): ${errText.slice(0, 120)}`);
  }

  // Step 2: Upload bytes in 8 MB chunks (or single finalize if <= 8 MB)
  const GRANULARITY = 8 * 1024 * 1024;
  let offset = 0;
  let finalPayload: { file?: { uri?: string; state?: string } } | null = null;

  while (offset < buffer.length) {
    const remaining = buffer.length - offset;
    const isFinal = remaining <= GRANULARITY;
    const chunkLen = isFinal ? remaining : GRANULARITY;
    const chunk = buffer.subarray(offset, offset + chunkLen);

    const upRes = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        "Content-Length": String(chunkLen),
        "X-Goog-Upload-Offset": String(offset),
        "X-Goog-Upload-Command": isFinal ? "upload, finalize" : "upload",
      },
      body: new Uint8Array(chunk),
    });

    if (!upRes.ok) {
      const errText = await upRes.text().catch(() => "");
      throw new Error(`Gemini upload chunk failed (${upRes.status}): ${errText.slice(0, 120)}`);
    }

    if (isFinal) {
      finalPayload = (await upRes.json()) as {
        file?: { uri?: string; state?: string };
      };
    }
    offset += chunkLen;
  }

  const fileUri = finalPayload?.file?.uri;
  if (!fileUri) {
    throw new Error("Gemini file URI qaytarilmadi.");
  }
  return fileUri;
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (!admin) {
    return NextResponse.json(
      { error: "Faqat adminlar PDF yuklashi mumkin." },
      { status: 401 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Serverda GEMINI_API_KEY sozlanmagan." },
      { status: 500 }
    );
  }

  try {
    const contentType = req.headers.get("content-type") || "";
    let buffer: Buffer | null = null;
    let mimeType = "application/pdf";
    let filename = "exam.pdf";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      if (!file || !(file instanceof Blob)) {
        return NextResponse.json({ error: "PDF fayl topilmadi." }, { status: 400 });
      }
      buffer = Buffer.from(await file.arrayBuffer());
      mimeType = file.type || "application/pdf";
      filename = file instanceof File ? file.name : "exam.pdf";
    } else {
      const body = (await req.json()) as { mediaId?: string; cleanupMedia?: boolean };
      if (!body.mediaId) {
        return NextResponse.json({ error: "mediaId ko'rsatilmagan." }, { status: 400 });
      }
      const stored = readStoredMedia(body.mediaId);
      if (!stored) {
        return NextResponse.json(
          { error: "Yuklangan PDF fayl serverda topilmadi. Qayta urinib ko'ring." },
          { status: 404 }
        );
      }
      buffer = stored.buffer;
      mimeType = stored.meta.mimeType || "application/pdf";
      filename = stored.meta.filename || "exam.pdf";
      if (body.cleanupMedia) {
        deleteStoredMedia(body.mediaId);
      }
    }

    const fileUri = await uploadBufferToGeminiFiles(
      buffer,
      mimeType,
      filename,
      apiKey
    );

    return NextResponse.json({
      ok: true,
      fileUri,
      mimeType,
      size: buffer.length,
    });
  } catch (err) {
    console.error("Admin gemini-file upload error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "PDF ni AI serveriga yuklashda xatolik yuz berdi.",
      },
      { status: 502 }
    );
  }
}
