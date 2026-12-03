import { type NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth-token";
import {
  findUserByEmail,
  persistUsersToKv,
  syncUsersFromKv,
  updateUserProfileAndData,
} from "@/lib/users-db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const currentToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const currentUser = await verifySessionToken(currentToken);

  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await syncUsersFromKv(true);
  const stored = findUserByEmail(currentUser.email);
  if (!stored) {
    return NextResponse.json({
      inProgress: {},
      attempts: [],
      activity: {},
      profile: {
        name: currentUser.name,
        birthYear: currentUser.birthYear,
        age: currentUser.age,
        goal: currentUser.goal,
        targetBand: currentUser.targetBand,
        dailyGoal: currentUser.dailyGoal,
        examDate: currentUser.examDate ?? null,
      },
    });
  }

  return NextResponse.json({
    inProgress: stored.inProgress || {},
    attempts: stored.attempts || [],
    activity: stored.activity || {},
    profile: {
      name: stored.name,
      phone: stored.phone,
      plan: stored.plan || "free",
      birthYear: stored.birthYear,
      age: stored.age,
      goal: stored.goal,
      targetBand: stored.targetBand,
      examDate: stored.examDate,
      dailyGoal: stored.dailyGoal,
    },
  });
}

type ProgressEntry = { answered: number; total: number; updatedAt: number };
type AttemptLike = {
  id?: string;
  testId?: string;
  submittedAt?: number;
  [key: string]: unknown;
};

function mergeAttempts(existing: unknown, incoming: unknown): AttemptLike[] {
  const map = new Map<string, AttemptLike>();
  const addList = (list: unknown) => {
    if (!Array.isArray(list)) return;
    for (const raw of list) {
      if (!raw || typeof raw !== "object") continue;
      const item = raw as AttemptLike;
      const key =
        typeof item.id === "string" && item.id.trim()
          ? item.id.trim()
          : `${String(item.testId || "test")}-${Number(item.submittedAt || 0)}`;
      const prev = map.get(key);
      if (
        !prev ||
        Number(item.submittedAt || 0) >= Number(prev.submittedAt || 0)
      ) {
        map.set(key, { ...item, id: key });
      }
    }
  };
  addList(existing);
  addList(incoming);
  return Array.from(map.values()).sort(
    (a, b) => Number(b.submittedAt || 0) - Number(a.submittedAt || 0)
  );
}

function mergeActivity(
  existing: Record<string, number> | undefined,
  incoming: Record<string, number> | undefined
): Record<string, number> {
  const out: Record<string, number> = { ...(existing || {}) };
  if (incoming && typeof incoming === "object") {
    for (const [day, count] of Object.entries(incoming)) {
      const n = Number(count || 0);
      if (Number.isFinite(n) && n > (out[day] || 0)) {
        out[day] = n;
      }
    }
  }
  return out;
}

function mergeInProgress(
  existing: Record<string, ProgressEntry> | undefined,
  incoming: Record<string, ProgressEntry> | undefined,
  mergedAttempts: AttemptLike[]
): Record<string, ProgressEntry> {
  const latestSubmitByTest = new Map<string, number>();
  for (const att of mergedAttempts) {
    if (typeof att.testId === "string") {
      const ts = Number(att.submittedAt || 0);
      if (ts > (latestSubmitByTest.get(att.testId) || 0)) {
        latestSubmitByTest.set(att.testId, ts);
      }
    }
  }

  const out: Record<string, ProgressEntry> = {};
  const addMap = (src: Record<string, ProgressEntry> | undefined) => {
    if (!src || typeof src !== "object") return;
    for (const [testId, entry] of Object.entries(src)) {
      if (!entry || typeof entry !== "object") continue;
      const ts = Number(entry.updatedAt || 0);
      const lastSubmit = latestSubmitByTest.get(testId) || 0;
      if (lastSubmit > 0 && lastSubmit >= ts) continue;
      const prev = out[testId];
      if (!prev || ts >= Number(prev.updatedAt || 0)) {
        out[testId] = entry;
      }
    }
  };
  addMap(existing);
  addMap(incoming);
  return out;
}

export async function POST(req: NextRequest) {
  const currentToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const currentUser = await verifySessionToken(currentToken);

  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      inProgress?: Record<string, ProgressEntry>;
      attempts?: unknown[];
      activity?: Record<string, number>;
      explicitReset?: boolean;
    };

    await syncUsersFromKv(true);
    const existing = findUserByEmail(currentUser.email);

    let nextAttempts: unknown[];
    let nextActivity: Record<string, number>;
    let nextInProgress: Record<string, ProgressEntry>;

    if (body.explicitReset === true) {
      nextAttempts = Array.isArray(body.attempts) ? body.attempts : [];
      nextActivity = body.activity || {};
      nextInProgress = body.inProgress || {};
    } else {
      nextAttempts = mergeAttempts(existing?.attempts, body.attempts);
      nextActivity = mergeActivity(existing?.activity, body.activity);
      nextInProgress = mergeInProgress(
        existing?.inProgress,
        body.inProgress,
        nextAttempts as AttemptLike[]
      );
    }

    const updated = updateUserProfileAndData(currentUser.email, {
      inProgress: nextInProgress,
      attempts: nextAttempts,
      activity: nextActivity,
    });
    await persistUsersToKv();

    return NextResponse.json({
      ok: true,
      attempts: nextAttempts,
      inProgress: nextInProgress,
      activity: nextActivity,
      updatedAt: updated?.updatedAt,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sync failed" },
      { status: 500 }
    );
  }
}
