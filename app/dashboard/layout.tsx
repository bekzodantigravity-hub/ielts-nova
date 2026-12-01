"use client";

import { AnimatePresence, motion } from "framer-motion";
import { LogOut, Menu, Moon, Shield, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/brand";
import { PageRouteTransition, ScrollProgressBar } from "@/components/motion";
import { Sidebar } from "@/components/sidebar";
import {
  getLocalAdminUsers,
  upsertLocalAdminUser,
} from "@/lib/admin-local-store";
import { DICT, type Lang } from "@/lib/i18n";
import {
  actions,
  type ClientAuthUser,
  reloadFromStorage,
  useAppState,
} from "@/lib/store";
import { cn } from "@/lib/utils";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const state = useAppState();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  const lang: Lang = state.lang;
  const t = DICT[lang].nav;

  const pathnameRef = useRef(pathname);
  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  const lastVerifyAtRef = useRef(0);

  const verifyGoogleSession = useCallback(async () => {
    lastVerifyAtRef.current = Date.now();
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      const data = (await res.json()) as {
        authenticated?: boolean;
        user?: ClientAuthUser | null;
        isAdmin?: boolean;
      };
      if (data.authenticated && data.user) {
        const localRow = getLocalAdminUsers().find(
          (u) => u.email.toLowerCase() === data.user!.email.toLowerCase()
        );
        const syncedUser: ClientAuthUser = {
          ...data.user,
          plan: localRow?.plan || data.user.plan || "free",
          phone: data.user.phone || localRow?.phone,
        };
        upsertLocalAdminUser({
          id: syncedUser.sub,
          email: syncedUser.email,
          name: syncedUser.name,
          phone: syncedUser.phone || "",
          plan: syncedUser.plan || "free",
          role: syncedUser.role || "user",
          targetBand: syncedUser.targetBand ?? 7.5,
        });
        actions.setAuthUser(syncedUser);
        setAuthChecked(true);
        return;
      }
      actions.clearAuthUser();
      setAuthChecked(true);
      const next = pathnameRef.current || "/dashboard";
      router.replace(`/?auth=required&next=${encodeURIComponent(next)}`);
    } catch {
      setAuthChecked(true);
    }
  }, [router]);

  useEffect(() => {
    void verifyGoogleSession();
    const onFocus = () => {
      reloadFromStorage();
      if (Date.now() - lastVerifyAtRef.current > 30_000) {
        void verifyGoogleSession();
      }
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [verifyGoogleSession]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const handleSignOut = () => {
    actions.clearAuthUser();
    try {
      document.cookie = "ielts_nova_session=; path=/; max-age=0; SameSite=Lax";
    } catch {}
    const logout = fetch("/api/auth/logout", {
      method: "POST",
      keepalive: true,
    }).catch(() => {});
    void Promise.race([
      logout,
      new Promise((resolve) => setTimeout(resolve, 800)),
    ]).then(() => {
      window.location.href = "/";
    });
  };

  const displayName =
    state.profile.name && state.profile.name !== "Candidate"
      ? state.profile.name
      : state.authUser?.name || "Candidate";

  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  const activePlan = (
    state.authUser?.plan ||
    state.profile.plan ||
    "free"
  ).toUpperCase();

  void authChecked;

  return (
    <div className="flex min-h-screen bg-[#F8F8F9] text-zinc-950 dark:bg-[#09090B] dark:text-zinc-50">
      <ScrollProgressBar />

      {/* Desktop Sidebar */}
      <motion.aside
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.14, ease: "easeOut" }}
        className={cn(
          "sticky top-0 hidden h-screen max-h-screen shrink-0 overflow-hidden border-r border-zinc-200/80 bg-white transition-[width] duration-200 lg:block dark:border-zinc-800/80 dark:bg-[#111113]",
          collapsed ? "w-[68px]" : "w-[248px]"
        )}
      >
        <Sidebar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed(!collapsed)}
        />
      </motion.aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-zinc-950/50 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="relative z-10 h-full max-h-screen w-[264px] overflow-hidden border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#111113]"
            >
              <Sidebar
                isMobile
                onCloseMobile={() => setMobileOpen(false)}
              />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Precision Architectural Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-zinc-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 dark:border-zinc-800/80 dark:bg-[#111113]/90">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50 lg:hidden dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 cursor-pointer"
            >
              <Menu className="h-4 w-4 pointer-events-none" />
            </button>
            <div className="lg:hidden">
              <BrandLogo compact />
            </div>

            {/* Quiet Architectural Telemetry Strip */}
            <div className="hidden items-center gap-3 sm:flex">
              <span className="inline-flex items-center gap-2 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C8102E]" />
                <span>{t.targetShort}</span>
                <span className="font-semibold tabular-nums text-zinc-950 dark:text-zinc-100">
                  {state.profile.targetBand.toFixed(1)}
                </span>
              </span>

              <span className="h-3.5 w-px bg-zinc-200 dark:bg-zinc-800" />

              <span
                data-testid="dashboard-plan-badge"
                className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-zinc-500 dark:text-zinc-400"
              >
                {activePlan}
              </span>

              <span className="h-3.5 w-px bg-zinc-200 dark:bg-zinc-800" />

              <Link
                href="/admin"
                prefetch={true}
                data-testid="topbar-admin-link"
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200/90 bg-zinc-50/80 px-2.5 py-1 font-mono text-[11px] font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-100 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-zinc-50"
              >
                <Shield className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400 pointer-events-none" />
                <span className="pointer-events-none">Admin</span>
              </Link>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <Link
              href="/admin"
              prefetch={true}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-zinc-300 hover:text-zinc-950 sm:hidden dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
              aria-label="Admin Panel"
            >
              <Shield className="h-4 w-4 pointer-events-none" />
            </Link>

            <button
              type="button"
              data-testid="theme-toggle"
              onClick={() => actions.toggleTheme()}
              title={state.theme === "dark" ? t.lightMode : t.darkMode}
              aria-label={state.theme === "dark" ? t.lightMode : t.darkMode}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200/90 bg-white text-zinc-600 transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-50 cursor-pointer"
            >
              {state.theme === "dark" ? (
                <Sun className="h-4 w-4 pointer-events-none" />
              ) : (
                <Moon className="h-4 w-4 pointer-events-none" />
              )}
            </button>

            <Link
              href="/dashboard/settings"
              prefetch={true}
              title={state.authUser?.email || displayName}
              className="relative z-20 cursor-pointer inline-flex items-center gap-2 rounded-lg border border-zinc-200/90 bg-white px-2.5 py-1 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
            >
              {state.authUser?.picture &&
              !state.authUser.picture.includes("backgroundColor=059669") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={state.authUser.picture}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="pointer-events-none h-6 w-6 rounded-md object-cover"
                />
              ) : (
                <span className="pointer-events-none flex h-6 w-6 items-center justify-center rounded-md bg-zinc-950 font-mono text-[10px] font-bold text-white dark:bg-zinc-100 dark:text-zinc-950">
                  {initials || "C"}
                </span>
              )}
              <span className="pointer-events-none hidden max-w-[140px] truncate text-xs font-medium text-zinc-900 sm:inline dark:text-zinc-100">
                {displayName}
              </span>
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              title={t.signOut}
              aria-label={t.signOut}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200/90 bg-white text-zinc-500 transition-colors hover:border-red-300 hover:bg-red-50/50 hover:text-red-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-red-900 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
            >
              <LogOut className="h-4 w-4 pointer-events-none" />
            </button>
          </div>
        </header>

        {/* Page Container */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <PageRouteTransition routeKey={pathname}>
            {children}
          </PageRouteTransition>
        </main>
      </div>
    </div>
  );
}
