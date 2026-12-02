import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import {
  cloudReadJson,
  cloudWriteJson,
  hasCloudStore,
  hasVercelBlob,
} from "./cloud-store";
import {
  compareSubmissionsForRank,
  computeEffectiveWritingBand,
  roundIeltsBand,
} from "./exam-grading";
import { createDefaultMock1, DEFAULT_EXAM_PASSWORD, MOCK_1_ID } from "./exam-mock1";
import type {
  ExamAnswerItem,
  ExamRoomStatus,
  ExamStartMode,
  ExamSubmissionRecord,
  ExamWritingMode,
  ListeningPartData,
  LobbyParticipant,
  MockExamConfig,
  MockExamPublicPayload,
  ReadingPassageData,
  TeacherAccount,
  WritingTask1Config,
} from "./exam-types";

interface ExamDatabaseSchema {
  mocks: Record<string, MockExamConfig>;
  lobby: Record<string, LobbyParticipant>;
  submissions: Record<string, ExamSubmissionRecord>;
  teachers: Record<string, TeacherAccount>;
}

const DB_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "ielts-nova-data")
  : path.join(process.cwd(), ".data");
const DB_FILE = path.join(DB_DIR, "cdi-exams.json");

declare global {
  // eslint-disable-next-line no-var
  var __ieltsNovaCdiExamDb: ExamDatabaseSchema | undefined;
  // eslint-disable-next-line no-var
  var __ieltsNovaSupabaseExamUnavailableUntil: number | undefined;
}

function getSupabase() {
  if (
    globalThis.__ieltsNovaSupabaseExamUnavailableUntil &&
    Date.now() < globalThis.__ieltsNovaSupabaseExamUnavailableUntil
  ) {
    return null;
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();
  if (
    !url ||
    !key ||
    url.includes("your-project") ||
    url.includes("gjjyewvprarucswkrgpu.supabase.co") ||
    key.includes("your-anon")
  ) {
    return null;
  }
  try {
    return createSupabaseClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  } catch {
    return null;
  }
}

function markSupabaseTemporarilyUnavailable() {
  globalThis.__ieltsNovaSupabaseExamUnavailableUntil = Date.now() + 60_000;
}

const CLOUD_MOCKS_KEY = "cdi-mocks-v1";
const CLOUD_LOBBY_KEY = "cdi-lobby-v1";
const CLOUD_SUBMISSIONS_KEY = "cdi-submissions-v1";
const CLOUD_TEACHERS_KEY = "cdi-teachers-v1";

async function kvReadMocks(): Promise<Record<string, MockExamConfig> | null> {
  return cloudReadJson<Record<string, MockExamConfig>>(CLOUD_MOCKS_KEY);
}

async function kvWriteMocks(map: Record<string, MockExamConfig>): Promise<boolean> {
  return cloudWriteJson(CLOUD_MOCKS_KEY, map);
}

async function kvReadLobby(): Promise<Record<string, LobbyParticipant> | null> {
  return cloudReadJson<Record<string, LobbyParticipant>>(CLOUD_LOBBY_KEY);
}

async function kvWriteLobby(map: Record<string, LobbyParticipant>): Promise<boolean> {
  return cloudWriteJson(CLOUD_LOBBY_KEY, map);
}

async function kvReadSubmissions(): Promise<Record<string, ExamSubmissionRecord> | null> {
  return cloudReadJson<Record<string, ExamSubmissionRecord>>(CLOUD_SUBMISSIONS_KEY);
}

async function kvWriteSubmissions(
  map: Record<string, ExamSubmissionRecord>
): Promise<boolean> {
  return cloudWriteJson(CLOUD_SUBMISSIONS_KEY, map);
}

async function kvReadTeachers(): Promise<Record<string, TeacherAccount> | null> {
  return cloudReadJson<Record<string, TeacherAccount>>(CLOUD_TEACHERS_KEY);
}

async function kvWriteTeachers(map: Record<string, TeacherAccount>): Promise<boolean> {
  return cloudWriteJson(CLOUD_TEACHERS_KEY, map);
}

export function getExamStorageMode():
  | "supabase"
  | "kv"
  | "local_disk"
  | "ephemeral_archive" {
  if (hasVercelBlob() || hasCloudStore()) return "kv";
  if (getSupabase()) return "supabase";
  return process.env.VERCEL ? "ephemeral_archive" : "local_disk";
}

function createInitialDb(): ExamDatabaseSchema {
  const mock1 = createDefaultMock1();
  return {
    mocks: { [mock1.id]: mock1 },
    lobby: {},
    submissions: {},
    teachers: {
      "teacher-super-1": {
        id: "teacher-super-1",
        name: "Bekzod (Super Admin)",
        email: "admin@ieltsnova.uz",
        role: "super_admin",
        createdAt: new Date().toISOString(),
      },
    },
  };
}

function readLocalDb(): ExamDatabaseSchema {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const initial = globalThis.__ieltsNovaCdiExamDb || createInitialDb();
      writeLocalDb(initial);
      return initial;
    }
    const raw = fs.readFileSync(DB_FILE, "utf8");
    if (!raw || !raw.trim()) {
      const initial = globalThis.__ieltsNovaCdiExamDb || createInitialDb();
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<ExamDatabaseSchema>;
    const fallback = createInitialDb();
    const db: ExamDatabaseSchema = {
      mocks: parsed.mocks && Object.keys(parsed.mocks).length > 0 ? parsed.mocks : fallback.mocks,
      lobby: parsed.lobby || {},
      submissions: parsed.submissions || {},
      teachers:
        parsed.teachers && Object.keys(parsed.teachers).length > 0
          ? parsed.teachers
          : fallback.teachers,
    };
    if (!db.mocks[MOCK_1_ID]) {
      db.mocks[MOCK_1_ID] = createDefaultMock1();
    }
    globalThis.__ieltsNovaCdiExamDb = db;
    return db;
  } catch {
    if (!globalThis.__ieltsNovaCdiExamDb) {
      globalThis.__ieltsNovaCdiExamDb = createInitialDb();
    }
    return globalThis.__ieltsNovaCdiExamDb;
  }
}

function writeLocalDb(db: ExamDatabaseSchema): void {
  globalThis.__ieltsNovaCdiExamDb = db;
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to persist CDI exam db locally:", err);
  }
}

export function toPublicMockPayload(mock: MockExamConfig): MockExamPublicPayload {
  const { password: _p, listeningKey: _lk, readingKey: _rk, ...rest } = mock;
  return {
    ...rest,
    hasPassword: Boolean(_p),
  };
}

export async function listMockExams(): Promise<MockExamConfig[]> {
  const db = readLocalDb();
  if (hasCloudStore()) {
    const cloudMocks = await kvReadMocks();
    if (cloudMocks && Object.keys(cloudMocks).length > 0) {
      db.mocks = { ...cloudMocks };
      if (!db.mocks[MOCK_1_ID]) {
        db.mocks[MOCK_1_ID] = createDefaultMock1();
      }
      writeLocalDb(db);
      return Object.values(db.mocks).sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt)
      );
    }
  }
  const sb = getSupabase();
  if (sb) {
    try {
      const { data, error } = await sb
        .from("cdi_mock_exams")
        .select("id, config_json, password, start_mode, status, started_at, writing_mode, title, subtitle, updated_at")
        .order("created_at", { ascending: true });
      if (!error && Array.isArray(data) && data.length > 0) {
        const merged: MockExamConfig[] = data.map((row) => {
          const cfg = (row.config_json || {}) as MockExamConfig;
          return {
            ...cfg,
            id: row.id,
            title: row.title || cfg.title,
            subtitle: row.subtitle || cfg.subtitle,
            password: row.password || cfg.password || DEFAULT_EXAM_PASSWORD,
            startMode: (row.start_mode as ExamStartMode) || cfg.startMode || "proctor",
            status: (row.status as ExamRoomStatus) || cfg.status || "waiting",
            startedAt: row.started_at ?? cfg.startedAt ?? null,
            writingMode: (row.writing_mode as ExamWritingMode) || cfg.writingMode || "task1_only",
            updatedAt: row.updated_at || cfg.updatedAt,
          };
        });
        for (const m of merged) {
          db.mocks[m.id] = m;
        }
        writeLocalDb(db);
        return merged;
      }
      if (error) markSupabaseTemporarilyUnavailable();
    } catch {
      markSupabaseTemporarilyUnavailable();
    }
  }
  return Object.values(db.mocks).sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt)
  );
}

export async function getMockExamById(mockId: string): Promise<MockExamConfig | null> {
  const all = await listMockExams();
  return all.find((m) => m.id === mockId) || null;
}

export async function saveMockExam(mock: MockExamConfig): Promise<MockExamConfig> {
  const updated: MockExamConfig = {
    ...mock,
    updatedAt: new Date().toISOString(),
  };
  const db = readLocalDb();
  if (hasCloudStore()) {
    const cloudMocks = (await kvReadMocks()) || {};
    const mergedMocks: Record<string, MockExamConfig> = {
      ...db.mocks,
      ...cloudMocks,
      [updated.id]: updated,
    };
    db.mocks = mergedMocks;
    writeLocalDb(db);
    await kvWriteMocks(mergedMocks);
  } else {
    db.mocks[updated.id] = updated;
    writeLocalDb(db);
  }

  const sb = getSupabase();
  if (sb) {
    try {
      const { error } = await sb.from("cdi_mock_exams").upsert({
        id: updated.id,
        title: updated.title,
        subtitle: updated.subtitle,
        password: updated.password,
        start_mode: updated.startMode,
        status: updated.status,
        started_at: updated.startedAt,
        writing_mode: updated.writingMode,
        config_json: updated,
        updated_at: updated.updatedAt,
      });
      if (error) markSupabaseTemporarilyUnavailable();
    } catch {
      markSupabaseTemporarilyUnavailable();
    }
  }
  return updated;
}

export async function createNewMockExam(input: {
  title: string;
  subtitle?: string;
  password?: string;
  startMode?: ExamStartMode;
  writingMode?: ExamWritingMode;
  readingDurationSeconds?: number;
  writingDurationSeconds?: number;
  listeningParts?: ListeningPartData[];
  listeningKey?: ExamAnswerItem[];
  readingPassages?: ReadingPassageData[];
  readingKey?: ExamAnswerItem[];
  writingTask1?: Partial<WritingTask1Config>;
  writingTask2Prompt?: string;
}): Promise<MockExamConfig> {
  const template = createDefaultMock1();
  const now = new Date().toISOString();
  const id = `mock-${Date.now().toString(36)}`;
  const writingMode: ExamWritingMode =
    input.writingMode === "task1_and_task2" ? "task1_and_task2" : "task1_only";
  const writingDurationSeconds =
    input.writingDurationSeconds ?? (writingMode === "task1_and_task2" ? 60 * 60 : 20 * 60);

  const resolvedListeningParts =
    Array.isArray(input.listeningParts) && input.listeningParts.length > 0
      ? input.listeningParts
      : template.listeningParts;
  const resolvedListeningKey =
    Array.isArray(input.listeningKey) && input.listeningKey.length > 0
      ? input.listeningKey
      : template.listeningKey;
  const resolvedReadingPassages =
    Array.isArray(input.readingPassages) && input.readingPassages.length > 0
      ? input.readingPassages
      : template.readingPassages;
  const resolvedReadingKey =
    Array.isArray(input.readingKey) && input.readingKey.length > 0
      ? input.readingKey
      : template.readingKey;

  const resolvedTask1: WritingTask1Config = {
    ...template.writingTask1,
    ...(input.writingTask1 || {}),
    prompt: input.writingTask1?.prompt?.trim() || template.writingTask1.prompt,
    title: input.writingTask1?.title?.trim() || template.writingTask1.title,
    chartTitle:
      input.writingTask1?.chartTitle?.trim() || template.writingTask1.chartTitle,
    imageUrl: input.writingTask1?.imageUrl ?? null,
  };

  const created: MockExamConfig = {
    ...template,
    id,
    title: input.title.trim(),
    subtitle:
      input.subtitle?.trim() ||
      (writingMode === "task1_and_task2"
        ? `Listening (${resolvedListeningKey.length} Q) · Reading (60:00) · Writing Task 1 + Task 2 (60:00)`
        : `Listening (${resolvedListeningKey.length} Q) · Reading (60:00) · Writing Task 1 (20:00)`),
    password: (input.password || DEFAULT_EXAM_PASSWORD).trim().toLowerCase(),
    startMode: input.startMode === "individual" ? "individual" : "proctor",
    status: "waiting",
    startedAt: null,
    currentSessionId: null,
    writingMode,
    readingDurationSeconds: input.readingDurationSeconds ?? 60 * 60,
    writingDurationSeconds,
    listeningParts: resolvedListeningParts,
    listeningKey: resolvedListeningKey,
    readingPassages: resolvedReadingPassages,
    readingKey: resolvedReadingKey,
    writingTask1: resolvedTask1,
    writingTask2:
      writingMode === "task1_and_task2"
        ? {
            title: "WRITING TASK 2",
            prompt:
              input.writingTask2Prompt?.trim() ||
              "You should spend about 40 minutes on this task.\n\nSome people think that universities should provide graduates with the knowledge and skills needed in the workplace. Others think that the true function of a university should be to give access to knowledge for its own sake, regardless of whether the course is useful to an employer.\n\nWhat, in your opinion, should be the main function of a university?\n\nWrite at least 250 words.",
            minWords: 250,
          }
        : null,
    createdAt: now,
    updatedAt: now,
  };

  return saveMockExam(created);
}

export async function deleteMockExam(mockId: string): Promise<boolean> {
  if (mockId === MOCK_1_ID) return false;
  const db = readLocalDb();
  if (hasCloudStore()) {
    const cloudMocks = (await kvReadMocks()) || { ...db.mocks };
    delete cloudMocks[mockId];
    db.mocks = cloudMocks;
    writeLocalDb(db);
    await kvWriteMocks(cloudMocks);
  } else {
    delete db.mocks[mockId];
    writeLocalDb(db);
  }
  const sb = getSupabase();
  if (sb) {
    try {
      await sb.from("cdi_mock_exams").delete().eq("id", mockId);
    } catch {
      markSupabaseTemporarilyUnavailable();
    }
  }
  return true;
}

// =========================================================================
// LOBBY MANAGEMENT (30-60 simultaneous candidates)
// =========================================================================

export async function joinExamLobby(input: {
  mockId: string;
  fullName: string;
  participantId?: string;
}): Promise<LobbyParticipant> {
  const now = new Date().toISOString();
  const id =
    input.participantId?.trim() ||
    `cand_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const participant: LobbyParticipant = {
    id,
    mockId: input.mockId,
    fullName: input.fullName.trim(),
    joinedAt: now,
    lastSeenAt: now,
    status: "waiting",
  };

  const db = readLocalDb();
  if (hasCloudStore()) {
    const cloudLobby = (await kvReadLobby()) || {};
    const existing = cloudLobby[id] || db.lobby[id];
    if (existing) {
      participant.joinedAt = existing.joinedAt;
      participant.status = existing.status;
    }
    cloudLobby[id] = participant;
    db.lobby = cloudLobby;
    writeLocalDb(db);
    await kvWriteLobby(cloudLobby);
  } else {
    const existing = db.lobby[id];
    if (existing) {
      participant.joinedAt = existing.joinedAt;
      participant.status = existing.status;
    }
    db.lobby[id] = participant;
    writeLocalDb(db);
  }

  const sb = getSupabase();
  if (sb) {
    try {
      const { error } = await sb.from("cdi_exam_lobby").upsert({
        id: participant.id,
        mock_id: participant.mockId,
        full_name: participant.fullName,
        status: participant.status,
        joined_at: participant.joinedAt,
        last_seen_at: participant.lastSeenAt,
      });
      if (error) markSupabaseTemporarilyUnavailable();
    } catch {
      markSupabaseTemporarilyUnavailable();
    }
  }
  return participant;
}

export async function touchLobbyParticipant(
  participantId: string,
  status?: "waiting" | "in_exam" | "submitted"
): Promise<void> {
  const now = new Date().toISOString();
  const db = readLocalDb();
  if (hasCloudStore()) {
    const cloudLobby = (await kvReadLobby()) || { ...db.lobby };
    if (cloudLobby[participantId]) {
      cloudLobby[participantId].lastSeenAt = now;
      if (status) cloudLobby[participantId].status = status;
      db.lobby = cloudLobby;
      writeLocalDb(db);
      await kvWriteLobby(cloudLobby);
    }
  } else if (db.lobby[participantId]) {
    db.lobby[participantId].lastSeenAt = now;
    if (status) db.lobby[participantId].status = status;
    writeLocalDb(db);
  }
  const sb = getSupabase();
  if (sb) {
    try {
      const patch: Record<string, string> = { last_seen_at: now };
      if (status) patch.status = status;
      await sb.from("cdi_exam_lobby").update(patch).eq("id", participantId);
    } catch {
      markSupabaseTemporarilyUnavailable();
    }
  }
}

export async function listLobbyParticipants(
  mockId: string
): Promise<LobbyParticipant[]> {
  const db = readLocalDb();
  if (hasCloudStore()) {
    const cloudLobby = await kvReadLobby();
    if (cloudLobby) {
      db.lobby = cloudLobby;
      writeLocalDb(db);
      return Object.values(db.lobby)
        .filter((p) => p.mockId === mockId)
        .sort((a, b) => a.joinedAt.localeCompare(b.joinedAt));
    }
  }
  const sb = getSupabase();
  if (sb) {
    try {
      const { data, error } = await sb
        .from("cdi_exam_lobby")
        .select("*")
        .eq("mock_id", mockId)
        .order("joined_at", { ascending: true });
      if (!error && Array.isArray(data)) {
        const list: LobbyParticipant[] = data.map((r) => ({
          id: r.id,
          mockId: r.mock_id,
          fullName: r.full_name,
          joinedAt: r.joined_at,
          lastSeenAt: r.last_seen_at,
          status: r.status,
        }));
        for (const p of list) db.lobby[p.id] = p;
        writeLocalDb(db);
        return list;
      }
      if (error) markSupabaseTemporarilyUnavailable();
    } catch {
      markSupabaseTemporarilyUnavailable();
    }
  }

  return Object.values(db.lobby)
    .filter((p) => p.mockId === mockId)
    .sort((a, b) => a.joinedAt.localeCompare(b.joinedAt));
}

export async function clearLobbyForMock(mockId: string): Promise<void> {
  const db = readLocalDb();
  if (hasCloudStore()) {
    const cloudLobby = (await kvReadLobby()) || { ...db.lobby };
    for (const [id, p] of Object.entries(cloudLobby)) {
      if (p.mockId === mockId) delete cloudLobby[id];
    }
    db.lobby = cloudLobby;
    writeLocalDb(db);
    await kvWriteLobby(cloudLobby);
  } else {
    for (const [id, p] of Object.entries(db.lobby)) {
      if (p.mockId === mockId) {
        delete db.lobby[id];
      }
    }
    writeLocalDb(db);
  }
  const sb = getSupabase();
  if (sb) {
    try {
      await sb.from("cdi_exam_lobby").delete().eq("mock_id", mockId);
    } catch {
      markSupabaseTemporarilyUnavailable();
    }
  }
}

// =========================================================================
// SUBMISSIONS & TEACHER GRADING
// =========================================================================

function pickFresherSubmission(
  a: ExamSubmissionRecord,
  b: ExamSubmissionRecord
): ExamSubmissionRecord {
  const aTime = a.gradedAt ? new Date(a.gradedAt).getTime() : 0;
  const bTime = b.gradedAt ? new Date(b.gradedAt).getTime() : 0;
  if (bTime > aTime) return { ...a, ...b };
  if (aTime > bTime) return { ...b, ...a };
  const aGrades =
    (a.writingBand !== null ? 1 : 0) +
    (typeof a.speakingBand === "number" ? 1 : 0) +
    (a.teacherFeedback ? 1 : 0);
  const bGrades =
    (b.writingBand !== null ? 1 : 0) +
    (typeof b.speakingBand === "number" ? 1 : 0) +
    (b.teacherFeedback ? 1 : 0);
  return bGrades > aGrades ? { ...a, ...b } : { ...b, ...a };
}

export async function saveExamSubmission(
  record: ExamSubmissionRecord
): Promise<ExamSubmissionRecord> {
  const db = readLocalDb();
  const existing = db.submissions[record.id];
  const merged = existing ? pickFresherSubmission(existing, record) : record;
  db.submissions[merged.id] = merged;
  if (db.lobby[merged.participantId]) {
    db.lobby[merged.participantId].status = "submitted";
    db.lobby[merged.participantId].lastSeenAt = new Date().toISOString();
  }
  writeLocalDb(db);

  // Sync to Cloud Store (Private Vercel Blob / KV) if configured
  if (hasCloudStore()) {
    const cloudMap = (await kvReadSubmissions()) || {};
    const cloudExisting = cloudMap[merged.id];
    cloudMap[merged.id] = cloudExisting
      ? pickFresherSubmission(cloudExisting, merged)
      : merged;
    await kvWriteSubmissions(cloudMap);
  }

  const sb = getSupabase();
  if (sb) {
    try {
      const { error } = await sb.from("cdi_exam_submissions").upsert({
        id: merged.id,
        mock_id: merged.mockId,
        mock_title: merged.mockTitle,
        participant_id: merged.participantId,
        full_name: merged.fullName,
        submitted_at: merged.submittedAt,
        tab_switch_count: merged.tabSwitchCount,
        listening_band: merged.listening.band,
        listening_raw: merged.listening.rawScore,
        reading_band: merged.reading.band,
        reading_raw: merged.reading.rawScore,
        writing_band: merged.writingBand,
        teacher_feedback: merged.teacherFeedback,
        graded_by: merged.gradedBy,
        graded_at: merged.gradedAt,
        payload_json: merged,
      });
      if (error) markSupabaseTemporarilyUnavailable();
    } catch {
      markSupabaseTemporarilyUnavailable();
    }
  }
  return merged;
}

export async function syncExamSubmissions(
  records: ExamSubmissionRecord[]
): Promise<ExamSubmissionRecord[]> {
  const db = readLocalDb();
  const cloudEnabled = hasCloudStore();
  const kvMap = cloudEnabled ? (await kvReadSubmissions()) || {} : null;
  let kvDirty = false;

  for (const incoming of records) {
    if (!incoming || !incoming.id || !incoming.fullName || !incoming.listening || !incoming.reading) {
      continue;
    }
    const existing = db.submissions[incoming.id];
    const next = existing ? pickFresherSubmission(existing, incoming) : incoming;
    db.submissions[next.id] = next;
    if (kvMap) {
      const kvExisting = kvMap[next.id];
      kvMap[next.id] = kvExisting ? pickFresherSubmission(kvExisting, next) : next;
      kvDirty = true;
    }
  }

  writeLocalDb(db);
  if (kvMap && kvDirty) {
    await kvWriteSubmissions(kvMap);
  }

  const sb = getSupabase();
  if (sb && records.length > 0) {
    try {
      const rows = records
        .filter((r) => r && r.id && r.fullName && r.listening && r.reading)
        .map((r) => ({
          id: r.id,
          mock_id: r.mockId,
          mock_title: r.mockTitle,
          participant_id: r.participantId,
          full_name: r.fullName,
          submitted_at: r.submittedAt,
          tab_switch_count: r.tabSwitchCount,
          listening_band: r.listening.band,
          listening_raw: r.listening.rawScore,
          reading_band: r.reading.band,
          reading_raw: r.reading.rawScore,
          writing_band: r.writingBand,
          teacher_feedback: r.teacherFeedback,
          graded_by: r.gradedBy,
          graded_at: r.gradedAt,
          payload_json: r,
        }));
      if (rows.length > 0) {
        const { error } = await sb.from("cdi_exam_submissions").upsert(rows);
        if (error) markSupabaseTemporarilyUnavailable();
      }
    } catch {
      markSupabaseTemporarilyUnavailable();
    }
  }

  return Object.values(db.submissions).sort(compareSubmissionsForRank);
}

export async function listExamSubmissions(
  mockId?: string
): Promise<ExamSubmissionRecord[]> {
  const db = readLocalDb();

  // Merge from KV if configured
  const kvMap = await kvReadSubmissions();
  if (kvMap) {
    for (const [id, rec] of Object.entries(kvMap)) {
      const existing = db.submissions[id];
      db.submissions[id] = existing ? pickFresherSubmission(existing, rec) : rec;
    }
    writeLocalDb(db);
  }

  const sb = getSupabase();
  if (sb) {
    try {
      let q = sb.from("cdi_exam_submissions").select("*");
      if (mockId) q = q.eq("mock_id", mockId);
      const { data, error } = await q;
      if (!error && Array.isArray(data)) {
        const list: ExamSubmissionRecord[] = data.map((row) => {
          const payload = (row.payload_json || {}) as ExamSubmissionRecord;
          return {
            ...payload,
            id: row.id,
            writingBand:
              row.writing_band !== null && row.writing_band !== undefined
                ? Number(row.writing_band)
                : payload.writingBand ?? null,
            teacherFeedback: row.teacher_feedback ?? payload.teacherFeedback ?? "",
            gradedBy: row.graded_by ?? payload.gradedBy ?? null,
            gradedAt: row.graded_at ?? payload.gradedAt ?? null,
          };
        });
        for (const s of list) {
          const existing = db.submissions[s.id];
          db.submissions[s.id] = existing ? pickFresherSubmission(existing, s) : s;
        }
        writeLocalDb(db);
        return Object.values(db.submissions)
          .filter((s) => (!mockId ? true : s.mockId === mockId))
          .sort(compareSubmissionsForRank);
      }
      if (error) markSupabaseTemporarilyUnavailable();
    } catch {
      markSupabaseTemporarilyUnavailable();
    }
  }

  return Object.values(db.submissions)
    .filter((s) => (!mockId ? true : s.mockId === mockId))
    .sort(compareSubmissionsForRank);
}

export async function updateSubmissionWritingGrade(input: {
  id: string;
  writingBand?: number | null;
  writingTask1Band?: number | null;
  writingTask2Band?: number | null;
  speakingBand?: number | null;
  teacherFeedback?: string;
  gradedBy: string;
  fallbackRecord?: ExamSubmissionRecord;
}): Promise<ExamSubmissionRecord | null> {
  const db = readLocalDb();
  let existing = db.submissions[input.id];
  if (!existing) {
    const kvMap = await kvReadSubmissions();
    if (kvMap && kvMap[input.id]) {
      existing = kvMap[input.id];
    }
  }
  if (!existing && input.fallbackRecord && input.fallbackRecord.id === input.id) {
    existing = input.fallbackRecord;
  }
  if (!existing) return null;

  const nextT1 =
    input.writingTask1Band !== undefined
      ? input.writingTask1Band !== null
        ? roundIeltsBand(input.writingTask1Band)
        : null
      : existing.writingTask1Band ?? null;
  const nextT2 =
    input.writingTask2Band !== undefined
      ? input.writingTask2Band !== null
        ? roundIeltsBand(input.writingTask2Band)
        : null
      : existing.writingTask2Band ?? null;

  const explicitWriting =
    input.writingBand !== undefined
      ? input.writingBand !== null
        ? roundIeltsBand(input.writingBand)
        : null
      : existing.writingBand;

  const computedWriting = computeEffectiveWritingBand({
    writingBand: explicitWriting,
    writingTask1Band: nextT1,
    writingTask2Band: nextT2,
  });

  const nextSpeaking =
    input.speakingBand !== undefined
      ? input.speakingBand !== null
        ? roundIeltsBand(input.speakingBand)
        : null
      : existing.speakingBand ?? null;

  const updated: ExamSubmissionRecord = {
    ...existing,
    writingTask1Band: nextT1 ?? (nextT2 === null ? computedWriting : null),
    writingTask2Band: nextT2,
    writingBand: computedWriting,
    speakingBand: nextSpeaking,
    teacherFeedback:
      input.teacherFeedback !== undefined
        ? input.teacherFeedback
        : existing.teacherFeedback,
    gradedBy: input.gradedBy,
    gradedAt: new Date().toISOString(),
  };
  return saveExamSubmission(updated);
}

export async function deleteExamSubmission(id: string): Promise<boolean> {
  const db = readLocalDb();
  delete db.submissions[id];
  writeLocalDb(db);
  if (hasCloudStore()) {
    const kvMap = (await kvReadSubmissions()) || { ...db.submissions };
    delete kvMap[id];
    await kvWriteSubmissions(kvMap);
  }
  const sb = getSupabase();
  if (sb) {
    try {
      await sb.from("cdi_exam_submissions").delete().eq("id", id);
    } catch {
      markSupabaseTemporarilyUnavailable();
    }
  }
  return true;
}

// =========================================================================
// TEACHERS / CO-ADMINS
// =========================================================================

export async function listTeachers(): Promise<TeacherAccount[]> {
  const db = readLocalDb();
  if (hasCloudStore()) {
    const cloudTeachers = await kvReadTeachers();
    if (cloudTeachers && Object.keys(cloudTeachers).length > 0) {
      db.teachers = cloudTeachers;
      writeLocalDb(db);
    }
  }
  return Object.values(db.teachers).sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt)
  );
}

export async function addTeacherAccount(input: {
  name: string;
  email: string;
}): Promise<TeacherAccount> {
  const db = readLocalDb();
  const id = `teacher_${Date.now().toString(36)}`;
  const item: TeacherAccount = {
    id,
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    role: "teacher",
    createdAt: new Date().toISOString(),
  };
  if (hasCloudStore()) {
    const cloudTeachers = (await kvReadTeachers()) || { ...db.teachers };
    cloudTeachers[id] = item;
    db.teachers = cloudTeachers;
    writeLocalDb(db);
    await kvWriteTeachers(cloudTeachers);
  } else {
    db.teachers[id] = item;
    writeLocalDb(db);
  }
  return item;
}

export async function removeTeacherAccount(id: string): Promise<boolean> {
  const db = readLocalDb();
  if (hasCloudStore()) {
    const cloudTeachers = (await kvReadTeachers()) || { ...db.teachers };
    if (cloudTeachers[id]?.role === "super_admin") return false;
    delete cloudTeachers[id];
    db.teachers = cloudTeachers;
    writeLocalDb(db);
    await kvWriteTeachers(cloudTeachers);
    return true;
  }
  if (db.teachers[id]?.role === "super_admin") return false;
  delete db.teachers[id];
  writeLocalDb(db);
  return true;
}
