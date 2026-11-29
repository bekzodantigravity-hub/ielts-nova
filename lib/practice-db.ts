import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { CustomPracticeTest } from "./exam-types";

interface PracticeDbSchema {
  tests: Record<string, CustomPracticeTest>;
}

const DB_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "ielts-nova-data")
  : path.join(process.cwd(), ".data");
const DB_FILE = path.join(DB_DIR, "practice-tests.json");
const KV_PRACTICE_KEY = "ielts_nova:cdi:practice_tests:v1";

declare global {
  // eslint-disable-next-line no-var
  var __ieltsNovaPracticeDb: PracticeDbSchema | undefined;
}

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

async function kvReadPractice(): Promise<Record<string, CustomPracticeTest> | null> {
  const kv = getKvConfig();
  if (!kv) return null;
  try {
    const res = await fetch(`${kv.url}/get/${encodeURIComponent(KV_PRACTICE_KEY)}`, {
      headers: { Authorization: `Bearer ${kv.token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: string | null };
    if (!data.result) return {};
    const parsed = JSON.parse(data.result) as Record<string, CustomPracticeTest>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return null;
  }
}

async function kvWritePractice(
  map: Record<string, CustomPracticeTest>
): Promise<boolean> {
  const kv = getKvConfig();
  if (!kv) return false;
  try {
    const res = await fetch(`${kv.url}/set/${encodeURIComponent(KV_PRACTICE_KEY)}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${kv.token}`,
        "Content-Type": "text/plain",
      },
      body: JSON.stringify(map),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function readLocalPracticeDb(): PracticeDbSchema {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const init: PracticeDbSchema = globalThis.__ieltsNovaPracticeDb || { tests: {} };
      writeLocalPracticeDb(init);
      return init;
    }
    const raw = fs.readFileSync(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<PracticeDbSchema>;
    const db: PracticeDbSchema = {
      tests: parsed.tests && typeof parsed.tests === "object" ? parsed.tests : {},
    };
    globalThis.__ieltsNovaPracticeDb = db;
    return db;
  } catch {
    if (!globalThis.__ieltsNovaPracticeDb) {
      globalThis.__ieltsNovaPracticeDb = { tests: {} };
    }
    return globalThis.__ieltsNovaPracticeDb;
  }
}

function writeLocalPracticeDb(db: PracticeDbSchema): void {
  globalThis.__ieltsNovaPracticeDb = db;
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to write practice-tests db:", err);
  }
}

export async function listCustomPracticeTests(
  skill?: "listening" | "reading"
): Promise<CustomPracticeTest[]> {
  const db = readLocalPracticeDb();
  const kvMap = await kvReadPractice();
  if (kvMap) {
    for (const [id, t] of Object.entries(kvMap)) {
      db.tests[id] = t;
    }
    writeLocalPracticeDb(db);
  }

  return Object.values(db.tests)
    .filter((t) => (!skill ? true : t.skill === skill))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getCustomPracticeTestById(
  id: string
): Promise<CustomPracticeTest | null> {
  const all = await listCustomPracticeTests();
  return all.find((t) => t.id === id) || null;
}

export async function saveCustomPracticeTest(
  test: CustomPracticeTest
): Promise<CustomPracticeTest> {
  const now = new Date().toISOString();
  const updated: CustomPracticeTest = {
    ...test,
    updatedAt: now,
    createdAt: test.createdAt || now,
  };
  const db = readLocalPracticeDb();
  db.tests[updated.id] = updated;
  writeLocalPracticeDb(db);

  const kvMap = await kvReadPractice();
  if (kvMap) {
    kvMap[updated.id] = updated;
    await kvWritePractice(kvMap);
  }
  return updated;
}

export async function syncCustomPracticeTests(
  tests: CustomPracticeTest[]
): Promise<CustomPracticeTest[]> {
  const db = readLocalPracticeDb();
  const kvMap = await kvReadPractice();
  let dirty = false;

  for (const t of tests) {
    if (!t || !t.id || !t.title) continue;
    if (!db.tests[t.id] || t.updatedAt > db.tests[t.id].updatedAt) {
      db.tests[t.id] = t;
      if (kvMap) {
        kvMap[t.id] = t;
        dirty = true;
      }
    }
  }
  writeLocalPracticeDb(db);
  if (kvMap && dirty) {
    await kvWritePractice(kvMap);
  }
  return Object.values(db.tests).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}

export async function deleteCustomPracticeTest(id: string): Promise<boolean> {
  const db = readLocalPracticeDb();
  delete db.tests[id];
  writeLocalPracticeDb(db);
  const kvMap = await kvReadPractice();
  if (kvMap && kvMap[id]) {
    delete kvMap[id];
    await kvWritePractice(kvMap);
  }
  return true;
}
