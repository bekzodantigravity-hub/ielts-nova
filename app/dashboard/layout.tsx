"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  FileText,
  Flame,
  Headphones,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeft,
  PenTool,
  Search,
  Settings,
  Shield,
  Sun,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { BrandLogo } from "@/components/brand";
import { PageRouteTransition } from "@/components/motion";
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
import { OFFICIAL_TESTS } from "@/lib/tests-registry";
import { cn } from "@/lib/utils";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const state = useAppState();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");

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
        return;
      }
      actions.clearAuthUser();
      setIsAdminUser(false);
      const next = pathnameRef.current || "/dashboard";
      router.replace(`/?auth=required&next=${encodeURIComponent(next)}`);
    } catch {}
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
    setCmdOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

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

  const resolvedAvatar =
    state.profile.avatarDataUrl ||
    (state.authUser?.picture &&
    !state.authUser.picture.includes("backgroundColor=059669")
      ? state.authUser.picture
      : null);

  const showAdminLink =
    isAdminUser ||
    state.authUser?.role === "admin" ||
    state.authUser?.email?.toLowerCase() === "bekzodhungary@gmail.com" ||
    state.authUser?.email?.toLowerCase() === "diyorbekzokirov@gmail.com";

  const quickItems = useMemo(() => {
    const base = [
      { label: t.home, group: "Sahifalar", href: "/dashboard", icon: LayoutDashboard },
      { label: t.fullMock || "To'liq Full Mock", group: "Sahifalar", href: "/dashboard/full-mock", icon: Layers },
      { label: t.practice, group: "Sahifalar", href: "/dashboard/practice", icon: FileText },
      { label: t.listening, group: "Modullar", href: "/dashboard/listening", icon: Headphones },
      { label: t.reading, group: "Modullar", href: "/dashboard/reading", icon: BookOpen },
      { label: t.writing, group: "Modullar", href: "/writing", icon: PenTool },
      { label: t.results, group: "Sahifalar", href: "/dashboard/results", icon: BarChart3 },
      { label: t.streak, group: "Sahifalar", href: "/dashboard/streak", icon: Flame },
      { label: t.settings, group: "Sahifalar", href: "/dashboard/settings", icon: Settings },
      ...(showAdminLink
        ? [{ label: "Admin Panel", group: "Boshqaruv", href: "/admin", icon: Shield }]
        : []),
    ];
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return base;
    const matchedPages = base.filter((i) => i.label.toLowerCase().includes(q));
    const matchedTests = OFFICIAL_TESTS.filter(
      (test) =>
        test.skill !== "full" &&
        (test.testNumber.toLowerCase().includes(q) ||
          test.skill.toLowerCase().includes(q))
    )
      .slice(0, 6)
      .map((test) => ({
        label: `${test.testNumber} — ${test.skill === "listening" ? "Listening" : "Reading"}`,
        group: "Testlar",
        href: test.routePath,
        icon: test.skill === "listening" ? Headphones : BookOpen,
      }));
    return [...matchedPages, ...matchedTests];
  }, [cmdQuery, showAdminLink, t]);

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#F4F3EF] text-[#181715] transition-colors duration-200 dark:bg-[#161615] dark:text-[#F5F4F0]">
      {/* =====================================================================
          COHESIVE DESKTOP TOP BAR (52px)
          Warm Alabaster in Light / Warm Espresso in Dark — Zero Color Clash!
          ===================================================================== */}
      <header className="flex h-[52px] shrink-0 items-center justify-between gap-3 bg-[#F4F3EF] px-3.5 sm:px-4 dark:bg-[#161615]">
        {/* Left: Brand + Sidebar Toggle */}
        <div className="flex items-center gap-2.5 lg:w-[228px]">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#615E57] transition-colors hover:bg-black/[0.05] hover:text-[#181715] lg:hidden dark:text-[#A8A49B] dark:hover:bg-white/[0.06] dark:hover:text-[#F5F4F0] cursor-pointer"
          >
            <Menu className="h-4 w-4 pointer-events-none" />
          </button>

          <BrandLogo href="/dashboard" />

          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            title={collapsed ? t.expand : t.collapse}
            className="ml-auto hidden h-7 w-7 items-center justify-center rounded-md text-[#8C887F] transition-colors hover:bg-black/[0.05] hover:text-[#181715] lg:flex dark:text-[#78746C] dark:hover:bg-white/[0.06] dark:hover:text-[#F5F4F0] cursor-pointer"
          >
            <PanelLeft className="h-4 w-4 pointer-events-none" />
          </button>
        </div>

        {/* Center: Refined Pill Search / Quick-Jump (⌘K) */}
        <div className="flex flex-1 justify-center px-2">
          <button
            type="button"
            onClick={() => {
              setCmdQuery("");
              setCmdOpen(true);
            }}
            className="flex h-8 w-full max-w-[360px] items-center justify-between gap-2 rounded-full border border-[#E5E2DC] bg-white/90 px-3.5 text-xs text-[#7D7970] shadow-[0_1px_2px_rgba(24,23,21,0.03)] transition-colors hover:border-[#D4D0C8] hover:text-[#181715] dark:border-[#2C2B28] dark:bg-[#1E1D1B] dark:text-[#8A867E] dark:shadow-none dark:hover:border-[#3E3C37] dark:hover:text-[#F5F4F0] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 truncate pointer-events-none">
              <Search className="h-3.5 w-3.5 shrink-0 opacity-70" />
              <span className="truncate">Qidirish yoki tezkor o&apos;tish...</span>
            </span>
            <kbd className="pointer-events-none hidden shrink-0 rounded bg-[#F4F3EF] px-1.5 py-0.5 font-sans text-[10px] font-medium text-[#7D7970] sm:inline-block dark:bg-[#2A2926] dark:text-[#9E9A90]">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Right: Admin Panel + Theme Toggle + Circular Avatar + Sign Out */}
        <div className="flex items-center gap-2">
          {showAdminLink && (
            <Link
              href="/admin"
              prefetch={true}
              data-testid="topbar-admin-link"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-white/90 px-2.5 text-xs font-medium text-[#47443E] transition-colors hover:border-[#D4D0C8] hover:bg-white hover:text-[#181715] dark:border-[#2C2B28] dark:bg-[#1E1D1B] dark:text-[#C4C0B7] dark:hover:border-[#3E3C37] dark:hover:bg-[#272623] dark:hover:text-[#F5F4F0]"
            >
              <Shield className="h-3.5 w-3.5 opacity-70 pointer-events-none" />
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
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E2DC] bg-white/90 text-[#5C5952] transition-colors hover:border-[#D4D0C8] hover:bg-white hover:text-[#181715] dark:border-[#2C2B28] dark:bg-[#1E1D1B] dark:text-[#A8A49B] dark:hover:border-[#3E3C37] dark:hover:bg-[#272623] dark:hover:text-[#F5F4F0] cursor-pointer"
          >
            {state.theme === "dark" ? (
              <Sun className="h-4 w-4 pointer-events-none" />
            ) : (
              <Moon className="h-4 w-4 pointer-events-none" />
            )}
          </button>

          {/* Circular Avatar (never clipped) */}
          <Link
            href="/dashboard/settings"
            prefetch={true}
            title={displayName}
            data-testid="topbar-avatar-link"
            className="relative z-20 flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full ring-1 ring-[#D6D3CB] transition-all hover:ring-[#181715] dark:ring-[#3A3833] dark:hover:ring-[#EFECE6] cursor-pointer"
          >
            {resolvedAvatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resolvedAvatar}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="pointer-events-none h-full w-full object-cover object-center"
              />
            ) : (
              <span className="pointer-events-none flex h-full w-full items-center justify-center bg-[#1F1E1C] text-[11px] font-semibold text-[#FAF9F6] dark:bg-[#EFECE6] dark:text-[#181715]">
                {initials || "C"}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={handleSignOut}
            title={t.signOut}
            aria-label={t.signOut}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8C887F] transition-colors hover:bg-black/[0.05] hover:text-[#B91C1C] dark:text-[#78746C] dark:hover:bg-white/[0.06] dark:hover:text-[#E05263] cursor-pointer"
          >
            <LogOut className="h-4 w-4 pointer-events-none" />
          </button>
        </div>
      </header>

      {/* =====================================================================
          WORKSPACE BODY: COHESIVE 240px SIDEBAR + SINGLE ROUNDED MAIN CANVAS
          ===================================================================== */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <aside
          className={cn(
            "hidden h-full shrink-0 overflow-hidden bg-[#F4F3EF] transition-[width] duration-200 lg:block dark:bg-[#161615]",
            collapsed ? "w-[64px]" : "w-[240px]"
          )}
        >
          <Sidebar collapsed={collapsed} />
        </aside>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/50 backdrop-blur-xs"
                onClick={() => setMobileOpen(false)}
              />
              <motion.aside
                initial={{ opacity: 0, x: -24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                className="relative z-10 h-full w-[256px] overflow-hidden border-r border-[#E7E5DF] bg-[#F4F3EF] dark:border-[#262522] dark:bg-[#161615]"
              >
                <Sidebar
                  isMobile
                  onCloseMobile={() => setMobileOpen(false)}
                />
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* SINGLE WIDE ROUNDED MAIN WORKSPACE CANVAS */}
        <main className="mx-2 mb-2 flex-1 min-w-0 min-h-0 overflow-y-auto rounded-2xl border border-[#E7E5DF] bg-white text-[#181715] shadow-[0_1px_3px_rgba(24,23,21,0.03)] transition-colors duration-200 lg:ml-0 lg:mr-2.5 lg:mb-2.5 dark:border-[#2A2926] dark:bg-[#1C1C1A] dark:text-[#F5F4F0] dark:shadow-none">
          <div className="mx-auto w-full max-w-5xl px-5 py-7 sm:px-9 sm:py-9">
            <PageRouteTransition routeKey={pathname}>
              {children}
            </PageRouteTransition>
          </div>
        </main>
      </div>

      {/* =====================================================================
          COMMAND PALETTE (⌘K QUICK JUMP)
          ===================================================================== */}
      <AnimatePresence>
        {cmdOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-20">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCmdOpen(false)}
              className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -8 }}
              transition={{ duration: 0.14 }}
              className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white text-[#181715] shadow-2xl dark:border-[#32312D] dark:bg-[#232220] dark:text-[#F5F4F0]"
            >
              <div className="flex items-center gap-2.5 border-b border-[#E7E5DF] px-4 py-3 dark:border-[#2E2D2A]">
                <Search className="h-4 w-4 text-[#8C887F]" />
                <input
                  type="text"
                  autoFocus
                  value={cmdQuery}
                  onChange={(e) => setCmdQuery(e.target.value)}
                  placeholder="Bo'lim yoki mock test qidiring..."
                  className="flex-1 bg-transparent text-sm text-[#181715] placeholder:text-[#949087] focus:outline-none dark:text-[#F5F4F0] dark:placeholder:text-[#78746C]"
                />
                <button
                  type="button"
                  onClick={() => setCmdOpen(false)}
                  className="rounded-md p-1 text-[#8C887F] hover:bg-black/[0.05] hover:text-[#181715] dark:hover:bg-white/[0.06] dark:hover:text-[#F5F4F0] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto p-2">
                {quickItems.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#8C887F]">
                    Hech narsa topilmadi.
                  </div>
                ) : (
                  quickItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.href + item.label}
                        type="button"
                        onClick={() => {
                          setCmdOpen(false);
                          router.push(item.href);
                        }}
                        className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[#47443E] transition-colors hover:bg-[#F4F3EF] hover:text-[#181715] dark:text-[#D1CDC4] dark:hover:bg-[#2C2B28] dark:hover:text-[#F5F4F0] cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 text-[#8C887F]" />
                          <span>{item.label}</span>
                        </span>
                        <span className="flex items-center gap-2 text-[11px] text-[#949087] dark:text-[#78746C]">
                          <span>{item.group}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
