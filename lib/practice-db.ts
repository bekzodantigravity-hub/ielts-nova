import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { cloudReadJson, cloudWriteJson, hasCloudStore } from "./cloud-store";
import type { CustomPracticeTest } from "./exam-types";

interface PracticeDbSchema {
  tests: Record<string, CustomPracticeTest>;
}

const DB_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "ielts-nova-data")
  : path.join(process.cwd(), ".data");
const DB_FILE = path.join(DB_DIR, "practice-tests.json");
const CLOUD_PRACTICE_KEY = "practice-tests-v1";

declare global {
  // eslint-disable-next-line no-var
  var __ieltsNovaPracticeDb: PracticeDbSchema | undefined;
}

async function kvReadPractice(): Promise<Record<string, CustomPracticeTest> | null> {
  return cloudReadJson<Record<string, CustomPracticeTest>>(CLOUD_PRACTICE_KEY);
}

async function kvWritePractice(
  map: Record<string, CustomPracticeTest>
): Promise<boolean> {
  return cloudWriteJson(CLOUD_PRACTICE_KEY, map);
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
    db.tests = { ...kvMap };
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

  if (hasCloudStore()) {
    const kvMap = (await kvReadPractice()) || { ...db.tests };
    kvMap[updated.id] = updated;
    await kvWritePractice(kvMap);
  }
  return updated;
}

export async function syncCustomPracticeTests(
  tests: CustomPracticeTest[]
): Promise<CustomPracticeTest[]> {
  const db = readLocalPracticeDb();
  const cloudEnabled = hasCloudStore();
  const kvMap = cloudEnabled ? (await kvReadPractice()) || { ...db.tests } : null;
  if (kvMap) {
    db.tests = { ...kvMap };
  }
  let dirty = false;

  for (const t of tests) {
    if (!t || !t.id || !t.title) continue;
    const existing = kvMap ? kvMap[t.id] : db.tests[t.id];
    if (!existing || t.updatedAt > existing.updatedAt) {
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
  if (hasCloudStore()) {
    const kvMap = (await kvReadPractice()) || { ...db.tests };
    delete kvMap[id];
    await kvWritePractice(kvMap);
  }
  return true;
}
