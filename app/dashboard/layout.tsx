"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, LogOut, Menu, Moon, Shield, Sun } from "lucide-react";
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
  const [isAdminUser, setIsAdminUser] = useState(false);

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
        setIsAdminUser(
          Boolean(data.isAdmin) ||
            syncedUser.role === "admin" ||
            syncedUser.email.toLowerCase() === "bekzodhungary@gmail.com" ||
            syncedUser.email.toLowerCase() === "diyorbekzokirov@gmail.com"
        );
        setAuthChecked(true);
        return;
      }
      actions.clearAuthUser();
      setIsAdminUser(false);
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

  const currentSectionTitle = (() => {
    if (pathname === "/dashboard") return t.home;
    if (pathname.startsWith("/dashboard/full-mock"))
      return t.fullMock || "To'liq Full Mock";
    if (pathname.startsWith("/dashboard/practice")) return t.practice;
    if (pathname.startsWith("/dashboard/listening")) return t.listening;
    if (pathname.startsWith("/dashboard/reading")) return t.reading;
    if (pathname.startsWith("/dashboard/results")) return t.results;
    if (pathname.startsWith("/dashboard/streak")) return t.streak;
    if (pathname.startsWith("/dashboard/settings")) return t.settings;
    return t.home;
  })();

  const showAdminLink =
    isAdminUser ||
    state.authUser?.role === "admin" ||
    state.authUser?.email?.toLowerCase() === "bekzodhungary@gmail.com" ||
    state.authUser?.email?.toLowerCase() === "diyorbekzokirov@gmail.com";

  void authChecked;

  return (
    <div className="flex min-h-screen bg-[#F8F9FB] text-slate-900 dark:bg-[#0B1120] dark:text-slate-50">
      <ScrollProgressBar />

      {/* Desktop Sidebar (256px) */}
      <motion.aside
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.14, ease: "easeOut" }}
        className={cn(
          "sticky top-0 hidden h-screen max-h-screen shrink-0 overflow-hidden border-r border-slate-200/80 bg-white transition-[width] duration-200 lg:block dark:border-white/[0.08] dark:bg-[#0F172A]",
          collapsed ? "w-[72px]" : "w-[256px]"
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
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="relative z-10 h-full max-h-screen w-[272px] overflow-hidden border-r border-slate-200 bg-white shadow-2xl dark:border-white/[0.08] dark:bg-[#0F172A]"
            >
              <Sidebar
                isMobile
                onCloseMobile={() => setMobileOpen(false)}
              />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean 64px Glass Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-md sm:px-8 dark:border-white/[0.08] dark:bg-[#0B1120]/80">
          {/* Left: Mobile Trigger + Clean Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 lg:hidden dark:border-white/10 dark:bg-[#151F32] dark:text-slate-200 cursor-pointer"
            >
              <Menu className="h-4 w-4 pointer-events-none" />
            </button>

            <div className="lg:hidden">
              <BrandLogo compact />
            </div>

            <nav
              aria-label="Breadcrumb"
              className="hidden items-center gap-2 text-sm sm:flex"
            >
              <Link
                href="/dashboard"
                className="font-medium text-slate-400 transition-colors hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
              >
                IELTS Nova
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-slate-300 dark:text-slate-600" />
              <span className="truncate font-semibold text-slate-900 dark:text-slate-50">
                {currentSectionTitle}
              </span>
            </nav>
          </div>

          {/* Right: Light/Dark Toggle + Subtle Admin Link + Clean User Chip */}
          <div className="flex items-center gap-2.5">
            {showAdminLink && (
              <Link
                href="/admin"
                prefetch={true}
                data-testid="topbar-admin-link"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-all hover:border-blue-200 hover:bg-blue-50/50 hover:text-blue-700 dark:border-white/10 dark:bg-[#151F32] dark:text-slate-300 dark:hover:border-blue-500/30 dark:hover:text-blue-400"
              >
                <Shield className="h-3.5 w-3.5 pointer-events-none" />
                <span className="pointer-events-none hidden sm:inline">
                  Admin Panel
                </span>
              </Link>
            )}

            <button
              type="button"
              data-testid="theme-toggle"
              onClick={() => actions.toggleTheme()}
              title={state.theme === "dark" ? t.lightMode : t.darkMode}
              aria-label={state.theme === "dark" ? t.lightMode : t.darkMode}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-white/10 dark:bg-[#151F32] dark:text-slate-300 dark:hover:border-white/20 dark:hover:bg-[#1E293B] dark:hover:text-white cursor-pointer"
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
              className="relative z-20 cursor-pointer inline-flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white py-1 pr-3 pl-1.5 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:bg-[#151F32] dark:hover:border-white/20 dark:hover:bg-[#1E293B]"
            >
              {state.authUser?.picture &&
              !state.authUser.picture.includes("backgroundColor=059669") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={state.authUser.picture}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="pointer-events-none h-7 w-7 rounded-lg object-cover"
                />
              ) : (
                <span className="pointer-events-none flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-[11px] font-semibold text-white">
                  {initials || "C"}
                </span>
              )}
              <span className="pointer-events-none hidden max-w-[140px] truncate text-xs font-semibold text-slate-800 sm:inline dark:text-slate-100">
                {displayName}
              </span>
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              title={t.signOut}
              aria-label={t.signOut}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-white/10 dark:bg-[#151F32] dark:text-slate-400 dark:hover:border-rose-500/30 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 cursor-pointer"
            >
              <LogOut className="h-4 w-4 pointer-events-none" />
            </button>
          </div>
        </header>

        {/* Generous Whitespace Content Canvas */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-8 sm:py-9">
          <PageRouteTransition routeKey={pathname}>
            {children}
          </PageRouteTransition>
        </main>
      </div>
    </div>
  );
}
