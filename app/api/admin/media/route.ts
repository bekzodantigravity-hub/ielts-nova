import { type NextRequest, NextResponse } from "next/server";
import { resolveAdminFromRequest } from "@/lib/admin-auth-server";
import {
  persistMediaToCloud,
  readStoredMedia,
  saveCompleteMedia,
  saveMediaChunk,
} from "@/lib/media-store";

export const dynamic = "force-dynamic";

async function requireAdmin(req: NextRequest) {
  return resolveAdminFromRequest(req);
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (!admin) {
    return NextResponse.json(
      { error: "Faqat adminlar fayl yuklashi mumkin." },
      { status: 401 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof Blob)) {
      return NextResponse.json(
        { error: "Fayl topilmadi." },
        { status: 400 }
      );
    }

    const uploadId = String(formData.get("uploadId") || "").trim();
    const chunkIndex = Number(formData.get("chunkIndex") || 0);
    const totalChunks = Math.max(1, Number(formData.get("totalChunks") || 1));
    const filename =
      String(formData.get("filename") || "").trim() ||
      (file instanceof File ? file.name : "upload.bin");
    const mimeType =
      String(formData.get("mimeType") || "").trim() || file.type || "";

    const arrayBuf = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);

    if (totalChunks > 1 && uploadId) {
      const result = saveMediaChunk({
        uploadId,
        chunkIndex,
        totalChunks,
        buffer,
        filename,
        mimeType,
      });

      if (!result.done || !result.meta) {
        return NextResponse.json({ ok: true, done: false, chunkIndex });
      }

      const assembled = readStoredMedia(result.meta.id);
      if (assembled) {
        await persistMediaToCloud(assembled.meta, assembled.buffer);
      }

      return NextResponse.json({
        ok: true,
        done: true,
        media: {
          ...result.meta,
          url: `/api/media/${result.meta.id}`,
        },
      });
    }

    const meta = saveCompleteMedia({
      id: uploadId || undefined,
      buffer,
      filename,
      mimeType,
    });
    await persistMediaToCloud(meta, buffer);

    return NextResponse.json({
      ok: true,
      done: true,
      media: {
        ...meta,
        url: `/api/media/${meta.id}`,
      },
    });
  } catch (err) {
    console.error("Admin media upload error:", err);
    return NextResponse.json(
      { error: "Faylni saqlashda xatolik yuz berdi." },
      { status: 500 }
    );
  }
}
