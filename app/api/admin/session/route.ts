import { type NextRequest, NextResponse } from "next/server";
import { resolveAdminFromRequest } from "@/lib/admin-auth-server";
import {
  ADMIN_SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  shouldUseSecureCookie,
  signAdminToken,
} from "@/lib/auth-token";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const admin = await resolveAdminFromRequest(req);
  if (!admin) {
    return NextResponse.json({ authenticated: false, admin: null });
  }

  const res = NextResponse.json({
    authenticated: true,
    admin: {
      email: admin.email,
      name: admin.name,
      role: admin.role,
      isPrimaryAdmin: admin.isPrimaryAdmin,
    },
  });

  // Automatically ensure admin session cookie is fresh for 1-click admin access
  const adminToken = await signAdminToken(admin.email);
  res.cookies.set({
    name: ADMIN_SESSION_COOKIE_NAME,
    value: adminToken,
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(req),
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  return res;
}
