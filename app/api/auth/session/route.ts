import { type NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE_NAME,
  isAdminEmail,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  shouldUseSecureCookie,
  signAdminToken,
  signSessionToken,
  verifyAdminToken,
  verifySessionToken,
} from "@/lib/auth-token";
import {
  findUserByEmail,
  isUserDeleted,
  syncUsersFromKv,
  upsertUser,
} from "@/lib/users-db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await syncUsersFromKv(true);

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const adminToken = req.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  const [user, adminSession] = await Promise.all([
    verifySessionToken(token),
    verifyAdminToken(adminToken),
  ]);

  if (!user) {
    return NextResponse.json({
      authenticated: false,
      user: null,
      isAdmin: Boolean(adminSession),
    });
  }

  const normEmail = user.email.trim().toLowerCase();
  const isPrimaryAdmin = await isAdminEmail(normEmail);
  let stored = findUserByEmail(normEmail);

  // Determine admin status strictly for THIS logged-in user (never bleed another user's admin cookie!)
  const isAdmin = isPrimaryAdmin
    ? true
    : stored
      ? stored.role === "admin"
      : user.role === "admin" ||
        (Boolean(adminSession) &&
          adminSession!.email.trim().toLowerCase() === normEmail);

  // If explicitly deleted by admin (or removed locally), log the user out cleanly
  if (
    !isAdmin &&
    (isUserDeleted(normEmail) || (!stored && !process.env.VERCEL))
  ) {
    return NextResponse.json({
      authenticated: false,
      user: null,
      isAdmin: false,
    });
  }

  // On Vercel serverless cold starts, re-hydrate user into this container's DB
  if (!stored && !isUserDeleted(normEmail)) {
    stored = upsertUser({
      email: normEmail,
      name: user.name,
      phone: user.phone,
      plan: user.plan || (isPrimaryAdmin ? "elite" : "free"),
      role: isAdmin ? "admin" : "user",
      picture: user.picture,
      birthYear: user.birthYear,
      age: user.age,
      goal: user.goal,
      targetBand: user.targetBand,
      dailyGoal: user.dailyGoal,
      examDate: user.examDate,
    });
  }

  const mergedUser = stored
    ? {
        ...user,
        sub: stored.id,
        name: stored.name || user.name,
        phone: stored.phone,
        plan: stored.plan || "free",
        role: isAdmin ? ("admin" as const) : ("user" as const),
        picture: stored.picture || user.picture,
        birthYear: stored.birthYear ?? user.birthYear,
        age: stored.age ?? user.age,
        goal: stored.goal ?? user.goal,
        targetBand: stored.targetBand ?? user.targetBand,
        dailyGoal: stored.dailyGoal ?? user.dailyGoal,
        examDate:
          stored.examDate !== undefined ? stored.examDate : user.examDate,
      }
    : {
        ...user,
        role: isAdmin ? ("admin" as const) : ("user" as const),
      };

  const res = NextResponse.json({
    authenticated: true,
    user: mergedUser,
    isAdmin,
  });

  const secure = shouldUseSecureCookie(req);

  // Keep cookies synced with latest DB role (promotion or revocation takes effect immediately)
  if (isAdmin) {
    const freshAdminToken = await signAdminToken(normEmail);
    res.cookies.set({
      name: ADMIN_SESSION_COOKIE_NAME,
      value: freshAdminToken,
      httpOnly: true,
      sameSite: "lax",
      secure,
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });
    if (user.role !== "admin") {
      const { token: refreshedSession } = await signSessionToken({
        sub: mergedUser.sub,
        email: mergedUser.email,
        name: mergedUser.name,
        phone: mergedUser.phone,
        plan: mergedUser.plan,
        role: "admin",
        picture: mergedUser.picture,
        birthYear: mergedUser.birthYear,
        age: mergedUser.age,
        goal: mergedUser.goal,
        targetBand: mergedUser.targetBand,
        dailyGoal: mergedUser.dailyGoal,
        examDate: mergedUser.examDate,
      });
      res.cookies.set({
        name: SESSION_COOKIE_NAME,
        value: refreshedSession,
        httpOnly: true,
        sameSite: "lax",
        secure,
        path: "/",
        maxAge: SESSION_TTL_SECONDS,
      });
    }
  } else {
    if (adminToken) {
      res.cookies.set({
        name: ADMIN_SESSION_COOKIE_NAME,
        value: "",
        httpOnly: true,
        sameSite: "lax",
        secure,
        path: "/",
        maxAge: 0,
      });
    }
    if (user.role === "admin") {
      const { token: downgradedSession } = await signSessionToken({
        sub: mergedUser.sub,
        email: mergedUser.email,
        name: mergedUser.name,
        phone: mergedUser.phone,
        plan: mergedUser.plan,
        role: "user",
        picture: mergedUser.picture,
        birthYear: mergedUser.birthYear,
        age: mergedUser.age,
        goal: mergedUser.goal,
        targetBand: mergedUser.targetBand,
        dailyGoal: mergedUser.dailyGoal,
        examDate: mergedUser.examDate,
      });
      res.cookies.set({
        name: SESSION_COOKIE_NAME,
        value: downgradedSession,
        httpOnly: true,
        sameSite: "lax",
        secure,
        path: "/",
        maxAge: SESSION_TTL_SECONDS,
      });
    }
  }

  return res;
}
