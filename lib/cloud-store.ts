import { del, get, list, put } from "@vercel/blob";

function getKvConfig(): { url: string; token: string } | null {
  const url = (
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");
  const token = (
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    ""
  ).trim();
  if (!url || !token) return null;
  return { url, token };
}

let blobStoreSuspended = false;

function markIfBlobSuspended(err: unknown) {
  const msg = err instanceof Error ? err.message : String(err || "");
  if (/suspended|quota|limit|threshold/i.test(msg)) {
    blobStoreSuspended = true;
  }
}

export function hasVercelBlob(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

export function isBlobWriteAvailable(): boolean {
  return hasVercelBlob() && !blobStoreSuspended;
}

export function hasCloudStore(): boolean {
  return hasVercelBlob() || Boolean(getKvConfig());
}

export function getCloudStoreProvider(): "vercel_blob" | "kv" | "local" {
  if (hasVercelBlob()) return "vercel_blob";
  if (getKvConfig()) return "kv";
  return "local";
}

function blobJsonPath(key: string): string {
  const safe = key.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `ielts-nova-db/${safe}.json`;
}

export async function cloudReadJson<T>(key: string): Promise<T | null> {
  if (hasVercelBlob()) {
    try {
      const res = await get(blobJsonPath(key), {
        access: "private",
        useCache: false,
      });
      if (!res || res.statusCode !== 200 || !res.stream) {
        return null;
      }
      const text = await new Response(res.stream).text();
      if (!text || !text.trim()) return null;
      return JSON.parse(text) as T;
    } catch {
      return null;
    }
  }

  const kv = getKvConfig();
  if (kv) {
    try {
      const res = await fetch(
        `${kv.url}/get/${encodeURIComponent(`ielts_nova:${key}`)}`,
        {
          headers: { Authorization: `Bearer ${kv.token}` },
          cache: "no-store",
        }
      );
      if (!res.ok) return null;
      const data = (await res.json()) as { result?: string | null };
      if (!data.result) return null;
      return JSON.parse(data.result) as T;
    } catch {
      return null;
    }
  }

  return null;
}

export async function cloudWriteJson<T>(key: string, data: T): Promise<boolean> {
  const serialized = JSON.stringify(data);
  let wrote = false;

  if (isBlobWriteAvailable()) {
    try {
      await put(blobJsonPath(key), serialized, {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        allowOverwrite: true,
      });
      wrote = true;
    } catch (err) {
      markIfBlobSuspended(err);
      console.error(`Vercel Blob JSON write failed for ${key}:`, err);
    }
  }

  const kv = getKvConfig();
  if (kv) {
    try {
      const res = await fetch(
        `${kv.url}/set/${encodeURIComponent(`ielts_nova:${key}`)}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${kv.token}`,
            "Content-Type": "text/plain",
          },
          body: serialized,
        }
      );
      if (res.ok) wrote = true;
    } catch (err) {
      console.error(`KV JSON write failed for ${key}:`, err);
    }
  }

  return wrote;
}

export async function cloudWriteBinary(
  pathname: string,
  buffer: Buffer,
  contentType: string
): Promise<boolean> {
  if (!isBlobWriteAvailable()) return false;
  try {
    await put(pathname, buffer, {
      access: "private",
      contentType: contentType || "application/octet-stream",
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    return true;
  } catch (err) {
    markIfBlobSuspended(err);
    console.error(`Vercel Blob binary write failed for ${pathname}:`, err);
    return false;
  }
}

export async function cloudReadBinary(
  pathname: string
): Promise<{ buffer: Buffer; contentType: string } | null> {
  if (!hasVercelBlob()) return null;
  try {
    const res = await get(pathname, {
      access: "private",
      useCache: false,
    });
    if (!res || res.statusCode !== 200 || !res.stream) return null;
    const ab = await new Response(res.stream).arrayBuffer();
    return {
      buffer: Buffer.from(ab),
      contentType: res.blob.contentType || "application/octet-stream",
    };
  } catch {
    return null;
  }
}

export async function cloudDeleteBinary(pathname: string): Promise<void> {
  if (!hasVercelBlob()) return;
  try {
    await del(pathname);
  } catch {}
}

export async function cloudListPrefix(prefix: string): Promise<string[]> {
  if (!hasVercelBlob()) return [];
  try {
    const out: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix, limit: 1000, cursor });
      for (const b of page.blobs) {
        out.push(b.pathname);
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return out;
  } catch (err) {
    console.error(`Vercel Blob list failed for ${prefix}:`, err);
    return [];
  }
}

export async function cloudDeleteMany(pathnames: string[]): Promise<void> {
  if (!hasVercelBlob() || pathnames.length === 0) return;
  try {
    await del(pathnames);
  } catch {}
}
