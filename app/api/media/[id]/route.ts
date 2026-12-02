import { type NextRequest, NextResponse } from "next/server";
import { readStoredMediaAsync } from "@/lib/media-store";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const media = await readStoredMediaAsync(id);

  if (!media) {
    return NextResponse.json({ error: "Media topilmadi." }, { status: 404 });
  }

  const { buffer, meta } = media;
  const total = buffer.length;
  const rangeHeader = req.headers.get("range");

  if (rangeHeader && rangeHeader.startsWith("bytes=")) {
    const [rawStart, rawEnd] = rangeHeader.replace(/^bytes=/, "").split("-");
    const start = Math.max(0, Number.parseInt(rawStart, 10) || 0);
    const end = rawEnd
      ? Math.min(total - 1, Number.parseInt(rawEnd, 10))
      : total - 1;

    if (start >= total || start > end) {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${total}` },
      });
    }

    const chunk = buffer.subarray(start, end + 1);
    return new NextResponse(new Uint8Array(chunk), {
      status: 206,
      headers: {
        "Content-Type": meta.mimeType,
        "Content-Range": `bytes ${start}-${end}/${total}`,
        "Accept-Ranges": "bytes",
        "Content-Length": String(chunk.length),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": meta.mimeType,
      "Content-Length": String(total),
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
