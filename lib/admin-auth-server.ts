import type { NextRequest } from "next/server";
import {
  ADMIN_SESSION_COOKIE_NAME,
  isAdminEmail,
  SESSION_COOKIE_NAME,
  verifyAdminToken,
  verifySessionToken,
} from "@/lib/auth-token";
import { findUserByEmail, syncUsersFromKv } from "@/lib/users-db";

export interface ResolvedAdmin {
  email: string;
  name: string;
  role: "admin";
  isPrimaryAdmin: boolean;
}

/**
 * Unified server-side admin resolver:
 * 1. Accepts any authenticated regular session (`ielts_nova_session`) whose email is
 *    a primary admin OR whose account has `role === "admin"` in users DB.
 * 2. Prevents cross-account admin cookie bleed: if a regular non-admin user is signed
 *    into `ielts_nova_session`, a stale `ielts_nova_admin_session` cookie from another
 *    account on the same browser will NEVER grant them admin access.
 * 3. Supports direct `/admin` login cookie (`ielts_nova_admin_session`) when no regular
 *    session is active, verifying the user hasn't been demoted in the DB.
 */
export async function resolveAdminFromRequest(
  req: NextRequest
): Promise<ResolvedAdmin | null> {
  await syncUsersFromKv(true);

  const userToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const adminToken = req.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value;

  const [user, adminCookie] = await Promise.all([
    verifySessionToken(userToken),
    verifyAdminToken(adminToken),
  ]);

  if (user) {
    const email = user.email.trim().toLowerCase();
    const isPrimary = await isAdminEmail(email);
    const stored = findUserByEmail(email);

    if (isPrimary) {
      return {
        email,
        name: stored?.name || user.name || "Admin",
        role: "admin",
        isPrimaryAdmin: true,
      };
    }

    if (stored) {
      if (stored.role === "admin") {
        return {
          email: stored.email,
          name: stored.name || user.name || stored.email.split("@")[0],
          role: "admin",
          isPrimaryAdmin: false,
        };
      }
      // Explicitly regular user in DB — never allow stale admin cookie from another account
      return null;
    }

    // Serverless cold start fallback where DB container has no record yet:
    // trust HMAC-signed session role or matching-email HMAC-signed admin cookie
    if (
      user.role === "admin" ||
      (adminCookie && adminCookie.email.trim().toLowerCase() === email)
    ) {
      return {
        email,
        name: user.name || email.split("@")[0],
        role: "admin",
        isPrimaryAdmin: false,
      };
    }

    return null;
  }

  // No regular user session active — fall back to dedicated admin session cookie
  if (adminCookie) {
    const email = adminCookie.email.trim().toLowerCase();
    const isPrimary = await isAdminEmail(email);
    const stored = findUserByEmail(email);

    if (isPrimary) {
      return {
        email,
        name: stored?.name || "Admin",
        role: "admin",
        isPrimaryAdmin: true,
      };
    }

    if (stored) {
      if (stored.role === "admin") {
        return {
          email: stored.email,
          name: stored.name || stored.email.split("@")[0],
          role: "admin",
          isPrimaryAdmin: false,
        };
      }
      return null;
    }

    return {
      email,
      name: email.split("@")[0],
      role: "admin",
      isPrimaryAdmin: false,
    };
  }

  return null;
}
