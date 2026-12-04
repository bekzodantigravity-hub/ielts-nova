"use client";

import { useSyncExternalStore } from "react";
import {
  type DesignThemeId,
  normalizeDesignTheme,
} from "./design-themes";
import type { Lang } from "./i18n";
import type { ActiveSkill, TestId } from "./tests-registry";
import { addDays, dateKey, parseKey, roundBand } from "./utils";

export type ThemeMode = "light" | "dark";

export interface QuestionResultItem {
  q: number;
  part: number;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  flagged?: boolean;
  note?: string;
}

export interface TestAttempt {
  id: string;
  testId: TestId;
  skill: ActiveSkill;
  rawScore: number;
  total: number;
  band: number;
  timeSpentSec: number;
  submittedAt: number;
  partScores: number[];
  partTotals: number[];
  questions: QuestionResultItem[];
}

export interface InProgressMeta {
  answered: number;
  total: number;
  updatedAt: number;
}

export type ClientUserPlan = "free" | "pro" | "elite";
export type ClientUserRole = "user" | "admin";

export interface Profile {
  name: string;
  phone?: string;
  plan?: ClientUserPlan;
  targetBand: number;
  examDate: string | null;
  dailyGoal: number;
  birthYear?: number;
  age?: number;
  goal?: string;
  avatarDataUrl?: string | null;
}

export interface ClientAuthUser {
  sub: string;
  email: string;
  name: string;
  phone?: string;
  plan?: ClientUserPlan;
  role?: ClientUserRole;
  picture?: string;
  provider: "google";
  birthYear?: number;
  age?: number;
  goal?: string;
  targetBand?: number;
  examDate?: string | null;
  dailyGoal?: number;
}

export interface AppState {
  theme: ThemeMode;
  designTheme: DesignThemeId;
  lang: Lang;
  authUser: ClientAuthUser | null;
  profile: Profile;
  inProgress: Partial<Record<TestId, InProgressMeta>>;
  attempts: TestAttempt[];
  activity: Record<string, number>;
}

export const STORAGE_KEY = "ielts-nova:v2";
export const THEME_KEY = "ielts-nova:theme";
export const DESIGN_THEME_KEY = "ielts-nova:design-theme";

export const DEFAULT_STATE: AppState = {
  theme: "light",
  designTheme: "default",
  lang: "uz",
  authUser: null,
  profile: {
    name: "Candidate",
    targetBand: 7.5,
    examDate: null,
    dailyGoal: 40,
    avatarDataUrl: null,
  },
  inProgress: {},
  attempts: [],
  activity: {},
};

let state: AppState = DEFAULT_STATE;
let loaded = false;
let lastRaw: string | null = null;
const listeners = new Set<() => void>();

function applyDomTheme(theme: ThemeMode, designTheme: DesignThemeId) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const effectiveDark = designTheme !== "default" ? true : theme === "dark";
  root.classList.toggle("dark", effectiveDark);
  root.style.colorScheme = effectiveDark ? "dark" : "light";
  if (designTheme !== "default") {
    root.setAttribute("data-design-theme", designTheme);
  } else {
    root.removeAttribute("data-design-theme");
  }
}

function parse(raw: string | null): AppState {
  const savedDesignTheme: DesignThemeId =
    typeof window !== "undefined"
      ? normalizeDesignTheme(window.localStorage.getItem(DESIGN_THEME_KEY))
      : "default";

  if (!raw) {
    if (typeof window !== "undefined") {
      if (savedDesignTheme !== "default") {
        return {
          ...DEFAULT_STATE,
          theme: "dark",
          designTheme: savedDesignTheme,
        };
      }
      const savedTheme = window.localStorage.getItem(THEME_KEY);
      if (savedTheme === "dark" || savedTheme === "light") {
        return { ...DEFAULT_STATE, theme: savedTheme, designTheme: "default" };
      }
    }
    return DEFAULT_STATE;
  }
  try {
    const p = JSON.parse(raw) as Partial<AppState>;
    const designTheme = normalizeDesignTheme(
      p.designTheme !== undefined ? p.designTheme : savedDesignTheme
    );
    const theme: ThemeMode =
      designTheme !== "default"
        ? "dark"
        : p.theme === "dark"
          ? "dark"
          : "light";
    const lang: Lang = "uz";
    const authUser =
      p.authUser &&
      p.authUser.provider === "google" &&
      typeof p.authUser.email === "string" &&
      p.authUser.sub !== "candidate-default" &&
      p.authUser.email.toLowerCase() !== "candidate@ieltsnova.uz"
        ? p.authUser
        : null;
    return {
      ...DEFAULT_STATE,
      ...p,
      theme,
      designTheme,
      lang,
      authUser,
      profile: { ...DEFAULT_STATE.profile, ...(p.profile ?? {}) },
      inProgress: p.inProgress ?? {},
      attempts: Array.isArray(p.attempts) ? p.attempts : [],
      activity: p.activity ?? {},
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function emit() {
  listeners.forEach((l) => l());
}

function mergeAttemptsList(
  serverAttempts: TestAttempt[] | undefined,
  localAttempts: TestAttempt[] | undefined
): TestAttempt[] {
  const map = new Map<string, TestAttempt>();
  const add = (list: TestAttempt[] | undefined) => {
    if (!Array.isArray(list)) return;
    for (const item of list) {
      if (!item || typeof item !== "object") continue;
      const key =
        typeof item.id === "string" && item.id.trim()
          ? item.id.trim()
          : `${item.testId}-${item.submittedAt}`;
      const prev = map.get(key);
      if (!prev || (item.submittedAt ?? 0) >= (prev.submittedAt ?? 0)) {
        map.set(key, { ...item, id: key });
      }
    }
  };
  add(serverAttempts);
  add(localAttempts);
  return Array.from(map.values()).sort(
    (a, b) => (b.submittedAt ?? 0) - (a.submittedAt ?? 0)
  );
}

function mergeActivityMaps(
  serverActivity: Record<string, number> | undefined,
  localActivity: Record<string, number> | undefined
): Record<string, number> {
  const out: Record<string, number> = { ...(serverActivity || {}) };
  if (localActivity && typeof localActivity === "object") {
    for (const [k, v] of Object.entries(localActivity)) {
      if (typeof v === "number" && v > (out[k] ?? 0)) {
        out[k] = v;
      }
    }
  }
  return out;
}

function mergeInProgressMaps(
  serverInProgress: Partial<Record<TestId, InProgressMeta>> | undefined,
  localInProgress: Partial<Record<TestId, InProgressMeta>> | undefined,
  mergedAttempts: TestAttempt[]
): Partial<Record<TestId, InProgressMeta>> {
  const latestSubmitByTest = new Map<string, number>();
  for (const att of mergedAttempts) {
    const prev = latestSubmitByTest.get(att.testId) ?? 0;
    if ((att.submittedAt ?? 0) > prev) {
      latestSubmitByTest.set(att.testId, att.submittedAt ?? 0);
    }
  }
  const out: Partial<Record<TestId, InProgressMeta>> = {};
  const add = (src: Partial<Record<TestId, InProgressMeta>> | undefined) => {
    if (!src || typeof src !== "object") return;
    for (const [tid, meta] of Object.entries(src) as [TestId, InProgressMeta | undefined][]) {
      if (!meta || typeof meta !== "object") continue;
      const lastSub = latestSubmitByTest.get(tid) ?? 0;
      if (lastSub > 0 && lastSub >= (meta.updatedAt ?? 0)) continue;
      const prev = out[tid];
      if (!prev || (meta.updatedAt ?? 0) >= (prev.updatedAt ?? 0)) {
        out[tid] = meta;
      }
    }
  };
  add(serverInProgress);
  add(localInProgress);
  return out;
}

let syncTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleServerSync(
  s: AppState,
  options?: { immediate?: boolean; explicitReset?: boolean }
) {
  if (typeof window === "undefined" || !s.authUser?.email) return;
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
  const send = () => {
    fetch("/api/auth/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        inProgress: s.inProgress,
        attempts: s.attempts,
        activity: s.activity,
        explicitReset: options?.explicitReset === true ? true : undefined,
      }),
    }).catch(() => {});
  };
  if (options?.immediate) {
    send();
  } else {
    syncTimer = setTimeout(send, 600);
  }
}

function persist(
  next: AppState,
  syncOptions: boolean | { immediate?: boolean; explicitReset?: boolean } = true
) {
  state = next;
  if (typeof window !== "undefined") {
    try {
      const raw = JSON.stringify(state);
      lastRaw = raw;
      window.localStorage.setItem(STORAGE_KEY, raw);
      window.localStorage.setItem(THEME_KEY, state.theme);
      window.localStorage.setItem(DESIGN_THEME_KEY, state.designTheme);
      if (state.authUser?.email) {
        const emailKey = state.authUser.email.toLowerCase().trim();
        window.localStorage.setItem(`ielts-nova:account:${emailKey}`, raw);
      }
    } catch {
      /* ignore quota errors */
    }
    applyDomTheme(state.theme, state.designTheme);
    if (syncOptions !== false) {
      scheduleServerSync(
        state,
        typeof syncOptions === "object" ? syncOptions : undefined
      );
    }
  }
  emit();
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  lastRaw = window.localStorage.getItem(STORAGE_KEY);
  state = parse(lastRaw);
  applyDomTheme(state.theme, state.designTheme);

  window.addEventListener("storage", (e) => {
    if (
      e.key === STORAGE_KEY ||
      e.key === DESIGN_THEME_KEY ||
      e.key === THEME_KEY ||
      e.key === null
    ) {
      lastRaw = window.localStorage.getItem(STORAGE_KEY);
      state = parse(lastRaw);
      applyDomTheme(state.theme, state.designTheme);
      emit();
    }
  });
}

export function reloadFromStorage() {
  if (typeof window === "undefined") return;
  load();
  const raw = window.localStorage.getItem(STORAGE_KEY);
  // Window focus fires this often; skip the re-render when storage did not change.
  if (raw === lastRaw) return;
  lastRaw = raw;
  state = parse(raw);
  applyDomTheme(state.theme, state.designTheme);
  emit();
}

function update(
  fn: (s: AppState) => AppState,
  syncOptions: boolean | { immediate?: boolean; explicitReset?: boolean } = true
) {
  load();
  const next = fn(state);
  if (next === state) return;
  persist(next, syncOptions);
}

// Pulls the server copy of progress and union-merges it in. Never wipes local or server attempts.
let lastServerPullAt = 0;
const SERVER_PULL_MIN_INTERVAL_MS = 30_000;

function pullServerState(emailKey: string) {
  if (typeof window === "undefined") return;
  lastServerPullAt = Date.now();
  fetch("/api/auth/sync", { cache: "no-store" })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (!data) return;
      let shouldPushLocalRescue = false;
      let mergedSnapshot: AppState | null = null;

      update((curr) => {
        if (
          !curr.authUser ||
          curr.authUser.email.toLowerCase().trim() !== emailKey
        ) {
          return curr;
        }
        const serverAttempts: TestAttempt[] = Array.isArray(data.attempts)
          ? data.attempts
          : [];
        const mergedAttempts = mergeAttemptsList(serverAttempts, curr.attempts);
        const mergedActivity = mergeActivityMaps(data.activity, curr.activity);
        const mergedInProgress = mergeInProgressMaps(
          data.inProgress,
          curr.inProgress,
          mergedAttempts
        );

        // If local device holds attempts/activity not yet in cloud, rescue them upward!
        const serverAttemptIds = new Set(serverAttempts.map((a) => a.id));
        const hasMissingAttempts = mergedAttempts.some(
          (a) => !serverAttemptIds.has(a.id)
        );
        const hasHigherActivity = Object.entries(mergedActivity).some(
          ([day, count]) => count > Number(data.activity?.[day] ?? 0)
        );
        if (hasMissingAttempts || hasHigherActivity) {
          shouldPushLocalRescue = true;
        }

        const nextState: AppState = {
          ...curr,
          inProgress: mergedInProgress,
          attempts: mergedAttempts,
          activity: mergedActivity,
        };
        mergedSnapshot = nextState;

        if (
          JSON.stringify(mergedAttempts) === JSON.stringify(curr.attempts) &&
          JSON.stringify(mergedInProgress) === JSON.stringify(curr.inProgress) &&
          JSON.stringify(mergedActivity) === JSON.stringify(curr.activity)
        ) {
          return curr;
        }
        return nextState;
      }, false);

      if (shouldPushLocalRescue && mergedSnapshot) {
        scheduleServerSync(mergedSnapshot, { immediate: true });
      }
    })
    .catch(() => {});
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => {
  load();
  return state;
};

const getServerSnapshot = () => DEFAULT_STATE;

export function useAppState() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export const actions = {
  setTheme(theme: ThemeMode) {
    update((s) => {
      // In any of the 10 custom design themes, Light/Dark switching is disabled (dark-only).
      if (s.designTheme !== "default") return s;
      return { ...s, theme };
    }, false);
  },
  toggleTheme() {
    update((s) => {
      // In any of the 10 custom design themes, Light/Dark toggle does not switch modes.
      if (s.designTheme !== "default") return s;
      return { ...s, theme: s.theme === "dark" ? "light" : "dark" };
    }, false);
  },
  setDesignTheme(designTheme: DesignThemeId) {
    const normalized = normalizeDesignTheme(designTheme);
    update((s) => {
      if (normalized === "default") {
        return { ...s, designTheme: "default" };
      }
      // Every custom design theme strictly runs in Dark mode.
      return { ...s, designTheme: normalized, theme: "dark" };
    }, false);
  },
  returnToMainLight() {
    update((s) => ({ ...s, designTheme: "default", theme: "light" }), false);
  },
  returnToDefaultDark() {
    update((s) => ({ ...s, designTheme: "default", theme: "dark" }), false);
  },
  setLang(_lang?: Lang) {
    update((s) => ({ ...s, lang: "uz" }), false);
  },
  setAuthUser(user: ClientAuthUser | null) {
    if (!user) {
      update((s) => ({ ...s, authUser: null }), false);
      return;
    }

    const emailKey = user.email.toLowerCase().trim();

    // Idempotent: the dashboard re-verifies the session on mount/focus. If nothing
    // changed, do NOT rewrite localStorage, re-render every subscriber or re-sync.
    const current = state.authUser;
    if (
      current &&
      current.email.toLowerCase().trim() === emailKey &&
      JSON.stringify(current) === JSON.stringify(user)
    ) {
      if (Date.now() - lastServerPullAt > SERVER_PULL_MIN_INTERVAL_MS) {
        pullServerState(emailKey);
      }
      return;
    }

    let accountScopedState: Partial<AppState> = {};

    if (typeof window !== "undefined") {
      try {
        const savedAccount = window.localStorage.getItem(`ielts-nova:account:${emailKey}`);
        if (savedAccount) {
          accountScopedState = JSON.parse(savedAccount);
        }
      } catch {
        /* ignore parse error */
      }
    }

    update((s) => {
      const isSameUser =
        s.authUser && s.authUser.email.toLowerCase().trim() === emailKey;

      const baseInProgress = isSameUser
        ? s.inProgress
        : accountScopedState.inProgress || {};
      const baseAttempts = isSameUser
        ? s.attempts
        : accountScopedState.attempts || [];
      const baseActivity = isSameUser
        ? s.activity
        : accountScopedState.activity || {};
      const baseProfile = isSameUser
        ? s.profile
        : accountScopedState.profile || DEFAULT_STATE.profile;

      return {
        ...s,
        authUser: user,
        inProgress: baseInProgress,
        attempts: baseAttempts,
        activity: baseActivity,
        profile: {
          ...baseProfile,
          name: user.name || baseProfile.name,
          phone: user.phone !== undefined ? user.phone : baseProfile.phone,
          plan: user.plan || baseProfile.plan || "free",
          birthYear: user.birthYear ?? baseProfile.birthYear,
          age: user.age ?? baseProfile.age,
          goal: user.goal ?? baseProfile.goal,
          targetBand: user.targetBand ?? baseProfile.targetBand,
          examDate:
            user.examDate !== undefined
              ? user.examDate
              : baseProfile.examDate,
          dailyGoal: user.dailyGoal ?? baseProfile.dailyGoal,
        },
      };
    }, false);

    if (typeof window !== "undefined") {
      pullServerState(emailKey);
    }
  },
  clearAuthUser() {
    if (typeof window !== "undefined" && state.authUser?.email) {
      const emailKey = state.authUser.email.toLowerCase().trim();
      try {
        window.localStorage.setItem(
          `ielts-nova:account:${emailKey}`,
          JSON.stringify(state)
        );
      } catch {}
    }
    update(
      (s) => ({
        ...s,
        authUser: null,
        inProgress: {},
        attempts: [],
        activity: {},
        profile: DEFAULT_STATE.profile,
      }),
      false
    );
  },
  setProfile(patch: Partial<Profile>) {
    update((s) => {
      const updatedProfile = { ...s.profile, ...patch };
      const updatedAuthUser =
        s.authUser && patch.name ? { ...s.authUser, name: patch.name } : s.authUser;
      return {
        ...s,
        profile: updatedProfile,
        authUser: updatedAuthUser,
      };
    }, false);
  },
  recordProgress(testId: TestId, answered: number, total = 40) {
    update((s) => {
      const prev = s.inProgress[testId]?.answered ?? 0;
      const delta = Math.max(0, answered - prev);
      const today = dateKey();
      const nextActivity =
        delta > 0
          ? { ...s.activity, [today]: (s.activity[today] ?? 0) + delta }
          : s.activity;
      return {
        ...s,
        activity: nextActivity,
        inProgress: {
          ...s.inProgress,
          [testId]: { answered, total, updatedAt: Date.now() },
        },
      };
    });
  },
  recordAttempt(attempt: Omit<TestAttempt, "id"> & { studentName?: string }) {
    update((s) => {
      if (
        s.attempts[0] &&
        s.attempts[0].testId === attempt.testId &&
        Math.abs(s.attempts[0].submittedAt - attempt.submittedAt) < 2000
      ) {
        return s;
      }
      const nextInProgress = { ...s.inProgress };
      delete nextInProgress[attempt.testId];
      const today = dateKey();
      const answeredCount = attempt.questions.filter(
        (q) => q.userAnswer.trim() !== ""
      ).length;
      const bump = Math.max(10, answeredCount);
      const trimmedName = attempt.studentName?.trim();
      const nextProfile =
        trimmedName && (!s.profile.name || s.profile.name === "Candidate")
          ? { ...s.profile, name: trimmedName }
          : s.profile;
      if (typeof window !== "undefined") {
        try {
          window.localStorage.removeItem(
            `ielts-nova:progress:${attempt.testId}`
          );
        } catch {
          /* ignore */
        }
      }
      const { studentName: _sn, ...cleanAttempt } = attempt;
      void _sn;
      return {
        ...s,
        profile: nextProfile,
        inProgress: nextInProgress,
        attempts: [
          { ...cleanAttempt, id: `${attempt.testId}-${attempt.submittedAt}` },
          ...s.attempts,
        ],
        activity: {
          ...s.activity,
          [today]: Math.max(s.activity[today] ?? 0, bump),
        },
      };
    }, { immediate: true });
  },
  reset() {
    if (typeof window !== "undefined") {
      try {
        const keysToRemove: string[] = [];
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i);
          if (k && k.startsWith("ielts-nova:progress:")) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach((k) => window.localStorage.removeItem(k));
      } catch {
        /* ignore */
      }
    }
    update(
      (s) => ({
        ...DEFAULT_STATE,
        theme: s.theme,
        designTheme: s.designTheme,
        lang: s.lang,
        authUser: s.authUser,
        profile: s.authUser
          ? { ...DEFAULT_STATE.profile, name: s.authUser.name }
          : DEFAULT_STATE.profile,
      }),
      { immediate: true, explicitReset: true }
    );
  },
};

export function computeStreak(activity: Record<string, number>) {
  const keys = Object.keys(activity)
    .filter((k) => activity[k] > 0)
    .sort();
  const set = new Set(keys);
  const todayCount = activity[dateKey()] ?? 0;

  let cursor = todayCount > 0 ? new Date() : addDays(new Date(), -1);
  let current = 0;
  while (set.has(dateKey(cursor))) {
    current++;
    cursor = addDays(cursor, -1);
  }

  let best = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const k of keys) {
    const d = parseKey(k);
    if (prev && Math.round((d.getTime() - prev.getTime()) / 86400000) === 1)
      run++;
    else run = 1;
    best = Math.max(best, run);
    prev = d;
  }
  return { current, best, todayCount, activeToday: todayCount > 0 };
}

export function testSummary(state: AppState, testId: TestId) {
  const attempts = state.attempts.filter((a) => a.testId === testId);
  const prog = state.inProgress[testId];
  const latest = attempts[0] ?? null;
  const bestBand =
    attempts.length > 0 ? Math.max(...attempts.map((a) => a.band)) : null;
  const status: "in_progress" | "completed" | "not_started" =
    prog && prog.answered > 0
      ? "in_progress"
      : attempts.length > 0
        ? "completed"
        : "not_started";
  return { attempts, prog, latest, bestBand, status };
}

export function overallEstimatedBand(state: AppState): number | null {
  if (state.attempts.length === 0) return null;
  const latestBySkill: Partial<Record<ActiveSkill, number>> = {};
  for (const a of state.attempts) {
    if (latestBySkill[a.skill] === undefined) {
      latestBySkill[a.skill] = a.band;
    }
  }
  const vals = Object.values(latestBySkill) as number[];
  if (vals.length === 0) return null;
  return roundBand(vals.reduce((sum, v) => sum + v, 0) / vals.length);
}
