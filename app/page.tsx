import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DirectAuthEntry } from "@/components/direct-auth-entry";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth-token";

export const dynamic = "force-dynamic";

export default async function RootEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ auth?: string; next?: string }>;
}) {
  const params = await searchParams;
  const rawNext = typeof params.next === "string" ? params.next : "";
  const safeNext =
    rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/dashboard";

  // If the visitor ALREADY has an active account session, go straight into their cabinet!
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = await verifySessionToken(token);

  if (user) {
    redirect(safeNext);
  }

  // No active account -> immediately open the full registration / sign-in flow (zero marketing/ad landing page!)
  return (
    <DirectAuthEntry
      nextPath={safeNext}
      requiredReason={params.auth === "required"}
    />
  );
}
