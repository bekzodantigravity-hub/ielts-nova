"use client";

import type { CustomPracticeTest } from "./exam-types";
import type { OfficialTest, TestId } from "./tests-registry";

export interface CustomPracticeSummary {
  id: string;
  skill: "listening" | "reading";
  title: string;
  subtitle: string;
  durationMinutes: number;
  extraCheckMinutes?: number;
  questionsCount: number;
  sectionsCount: number;
  sectionsSummary: { label: string; title: string; range: string }[];
  createdAt: string;
}

export function customSummaryToOfficialTest(
  s: CustomPracticeSummary
): OfficialTest {
  const isListening = s.skill === "listening";
  return {
    id: s.id as TestId,
    skill: s.skill,
    volume: "Custom CDI",
    testNumber: s.title,
    code: isListening ? "ADMIN · LISTENING" : "ADMIN · READING",
    titleEn: s.title,
    titleUz: s.title,
    titleRu: s.title,
    subtitleEn: s.subtitle,
    subtitleUz: s.subtitle,
    subtitleRu: s.subtitle,
    durationMinutes: s.durationMinutes || (isListening ? 30 : 60),
    extraCheckMinutes: s.extraCheckMinutes,
    questionsCount: s.questionsCount || 40,
    sectionsCount: s.sectionsCount || (isListening ? 4 : 3),
    formatBadge: "CDI PDF",
    htmlPath: "",
    routePath: `/test/${s.id}`,
    topics: (s.sectionsSummary || []).map((x) => x.title).filter(Boolean),
    sections: (s.sectionsSummary || []).map((sec, idx) => ({
      index: idx + 1,
      labelEn: sec.label,
      labelUz: sec.label,
      labelRu: sec.label,
      title: sec.title || sec.label,
      range: sec.range || "",
      questionTypesEn: isListening ? "Official CDI Listening" : "Official CDI Reading",
      questionTypesUz: isListening ? "Rasmiy CDI Listening" : "Rasmiy CDI Reading",
      questionTypesRu: isListening ? "Официальный CDI Listening" : "Официальный CDI Reading",
      count: isListening ? 10 : idx === 2 ? 14 : 13,
    })),
  };
}

const PRACTICE_ARCHIVE_KEY = "ielts_nova_custom_practice_tests_v1";
const PRACTICE_DELETED_KEY = "ielts_nova_custom_practice_deleted_v1";

export function getDeletedPracticeIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PRACTICE_DELETED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

export function getArchivedPracticeTests(): CustomPracticeTest[] {
  if (typeof window === "undefined") return [];
  try {
    const deleted = new Set(getDeletedPracticeIds());
    const raw = window.localStorage.getItem(PRACTICE_ARCHIVE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as CustomPracticeTest[])
      .filter((t) => t && typeof t.id === "string" && !deleted.has(t.id))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export function saveArchivedPracticeTests(list: CustomPracticeTest[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PRACTICE_ARCHIVE_KEY, JSON.stringify(list));
  } catch {}
}

export function upsertArchivedPracticeTest(
  test: CustomPracticeTest
): CustomPracticeTest[] {
  const list = getArchivedPracticeTests();
  const byId = new Map<string, CustomPracticeTest>();
  for (const t of list) byId.set(t.id, t);
  byId.set(test.id, test);
  const next = Array.from(byId.values()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  saveArchivedPracticeTests(next);
  return next;
}

export function markPracticeDeletedLocally(id: string): void {
  if (typeof window === "undefined") return;
  try {
    const deleted = new Set(getDeletedPracticeIds());
    deleted.add(id);
    window.localStorage.setItem(
      PRACTICE_DELETED_KEY,
      JSON.stringify(Array.from(deleted))
    );
    const remaining = getArchivedPracticeTests().filter((t) => t.id !== id);
    saveArchivedPracticeTests(remaining);
  } catch {}
}

export function mergeServerAndArchivedPracticeTests(
  serverList: CustomPracticeTest[]
): { merged: CustomPracticeTest[]; missingOnServer: CustomPracticeTest[] } {
  const deleted = new Set(getDeletedPracticeIds());
  const local = getArchivedPracticeTests();
  const serverIds = new Set(serverList.map((t) => t.id));
  const byId = new Map<string, CustomPracticeTest>();

  for (const l of local) {
    if (!deleted.has(l.id)) byId.set(l.id, l);
  }
  for (const s of serverList) {
    if (!s || !s.id || deleted.has(s.id)) continue;
    const prev = byId.get(s.id);
    if (!prev || s.updatedAt >= prev.updatedAt) {
      byId.set(s.id, s);
    }
  }
  const merged = Array.from(byId.values()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  saveArchivedPracticeTests(merged);
  const missingOnServer = merged.filter((m) => !serverIds.has(m.id));
  return { merged, missingOnServer };
}
