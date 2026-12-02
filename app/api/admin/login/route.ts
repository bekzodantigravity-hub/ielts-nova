import { type NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE_NAME,
  getAdminDisplayName,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  shouldUseSecureCookie,
  signAdminToken,
  signSessionToken,
  verifyAdminCredentials,
} from "@/lib/auth-token";
import {
  findUserByEmail,
  persistUsersToKv,
  syncUsersFromKv,
  upsertUser,
} from "@/lib/users-db";

export async function POST(req: NextRequest) {
  try {
    await syncUsersFromKv(true);

    const body = (await req.json()) as {
      email?: string;
      password?: string;
    };

    const email = (body.email ?? "").trim().toLowerCase();
    const password = (body.password ?? "").trim();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Admin login (email) va parolni kiriting." },
        { status: 400 }
      );
    }

    const isPrimaryValid = await verifyAdminCredentials(email, password);
    const existing = findUserByEmail(email);
    const isPromotedAdminValid =
      Boolean(existing) &&
      existing?.role === "admin" &&
      Boolean(existing.password) &&
      existing.password === password;

    if (!isPrimaryValid && !isPromotedAdminValid) {
      return NextResponse.json(
        { error: "Login yoki parol noto'g'ri, yoki bu hisobda Admin huquqi yo'q!" },
        { status: 401 }
      );
    }

    const defaultAdminName = isPrimaryValid
      ? await getAdminDisplayName(email)
      : existing?.name || email.split("@")[0];
    const adminStored = upsertUser({
      email,
      password,
      name: existing?.name || defaultAdminName,
      phone: existing?.phone || "",
      plan: existing?.plan || (isPrimaryValid ? "elite" : "free"),
      role: "admin",
      targetBand: existing?.targetBand ?? 8.5,
      picture:
        existing?.picture ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(defaultAdminName)}&backgroundColor=059669`,
    });
    await persistUsersToKv();

    const [adminToken, { token: userToken }] = await Promise.all([
      signAdminToken(email),
      signSessionToken({
        sub: adminStored.id,
        email: adminStored.email,
        name: adminStored.name,
        phone: adminStored.phone,
        plan: adminStored.plan || "free",
        role: "admin",
        picture: adminStored.picture,
        birthYear: adminStored.birthYear,
        age: adminStored.age,
        goal: adminStored.goal,
        targetBand: adminStored.targetBand,
      }),
    ]);

    const secure = shouldUseSecureCookie(req);
    const res = NextResponse.json({
      ok: true,
      admin: {
        email: adminStored.email,
        name: adminStored.name,
      },
    });

    res.cookies.set({
      name: ADMIN_SESSION_COOKIE_NAME,
      value: adminToken,
      httpOnly: true,
      sameSite: "lax",
      secure,
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });

    res.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: userToken,
      httpOnly: true,
      sameSite: "lax",
      secure,
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });

    return res;
  } catch {
    return NextResponse.json(
      { error: "Admin avtorizatsiyada xatolik yuz berdi." },
      { status: 500 }
    );
  }
}
