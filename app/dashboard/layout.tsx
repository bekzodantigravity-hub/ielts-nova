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
  clearAdminSession,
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

function getCleanInitials(rawName: string): string {
  const cleaned = rawName.replace(/\s*\([^)]*\)\s*/g, " ").trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return (words[0]?.[0] || "C").toUpperCase();
}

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
        const resolvedIsAdmin =
          Boolean(data.isAdmin) ||
          syncedUser.role === "admin" ||
          syncedUser.email.toLowerCase() === "bekzodhungary@gmail.com" ||
          syncedUser.email.toLowerCase() === "diyorbekzokirov@gmail.com";
        if (!resolvedIsAdmin) {
          clearAdminSession();
        }
        setIsAdminUser(resolvedIsAdmin);
        return;
      }
      clearAdminSession();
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
    clearAdminSession();
    actions.clearAuthUser();
    try {
      document.cookie = "ielts_nova_session=; path=/; max-age=0; SameSite=Lax";
      document.cookie = "ielts_nova_admin_session=; path=/; max-age=0; SameSite=Lax";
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

  const initials = getCleanInitials(displayName);

  const resolvedAvatar =
    state.profile.avatarDataUrl ||
    (state.authUser?.picture &&
    !state.authUser.picture.includes("dicebear.com")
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
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#E6DEC8] text-[#1E1A14] transition-colors duration-200 dark:bg-[#0A1525] dark:text-[#F8FAFC]">
      {/* =====================================================================
          DESKTOP TOP BAR (52px) — Warm Sand #E6DEC8 Light / Deep Navy #0A1525 Dark
          ===================================================================== */}
      <header className="flex h-[52px] shrink-0 items-center justify-between gap-2 border-b border-[#D4C9B0] bg-[#E6DEC8] px-3 sm:gap-3 sm:px-4 dark:border-[#1B2E48] dark:bg-[#0A1525]">
        {/* Left: Brand + Sidebar Toggle */}
        <div
          className={cn(
            "flex shrink-0 items-center gap-2 transition-all duration-200 sm:gap-2.5",
            collapsed ? "lg:w-[132px]" : "lg:w-[228px]"
          )}
        >
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#4A4235] transition-colors hover:bg-[#D8CEB8]/80 hover:text-[#1E1A14] lg:hidden dark:text-[#8BA0BD] dark:hover:bg-[#1A2E4C] dark:hover:text-[#F8FAFC] cursor-pointer"
          >
            <Menu className="h-4 w-4 pointer-events-none" />
          </button>

          <BrandLogo href="/dashboard" />

          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            title={collapsed ? t.expand : t.collapse}
            aria-label={collapsed ? t.expand : t.collapse}
            className="ml-auto hidden h-7 w-7 items-center justify-center rounded-md text-[#786D5B] transition-all duration-200 hover:bg-[#D8CEB8]/80 hover:text-[#1E1A14] lg:flex dark:text-[#8BA0BD] dark:hover:bg-[#1A2E4C] dark:hover:text-[#F8FAFC] cursor-pointer"
          >
            <PanelLeft className="h-4 w-4 pointer-events-none" />
          </button>
        </div>

        {/* Center: Pill Search / Quick-Jump (⌘K) — hidden on tiny <640px phones so Logo & Admin never crowd */}
        <div className="hidden min-w-0 flex-1 justify-end px-1 sm:flex md:justify-center md:px-2">
          <button
            type="button"
            onClick={() => {
              setCmdQuery("");
              setCmdOpen(true);
            }}
            aria-label="Qidirish"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#CFC3A9] bg-[#F3EDE0] text-[#786D5B] shadow-2xs transition-colors hover:border-[#B45309]/50 hover:text-[#1E1A14] md:w-full md:max-w-[420px] md:justify-between md:gap-2 md:rounded-full md:px-3.5 md:text-xs dark:border-[#2A4263] dark:bg-[#091322] dark:text-[#8BA0BD] dark:shadow-none dark:hover:border-[#3B82F6]/60 dark:hover:text-[#F8FAFC] cursor-pointer"
          >
            <span className="inline-flex min-w-0 items-center gap-2 truncate pointer-events-none">
              <Search className="h-3.5 w-3.5 shrink-0 opacity-75" />
              <span className="hidden truncate md:inline">
                Qidirish yoki tezkor o&apos;tish...
              </span>
            </span>
            <kbd className="pointer-events-none hidden shrink-0 rounded bg-[#E6DEC8] px-1.5 py-0.5 font-sans text-[10px] font-medium text-[#4A4235] md:inline-block dark:bg-[#13233A] dark:text-[#CBD5E1]">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Right: Admin Panel + Theme Toggle + Circular Avatar + Sign Out */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {showAdminLink && (
            <Link
              href="/admin"
              prefetch={true}
              data-testid="topbar-admin-link"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#CFC3A9] bg-[#F8F4EA] px-2.5 text-xs font-medium text-[#4A4235] shadow-2xs transition-colors hover:border-[#B45309]/50 hover:bg-[#F3EDE0] hover:text-[#1E1A14] dark:border-[#243B5A] dark:bg-[#13233A] dark:text-[#CBD5E1] dark:shadow-none dark:hover:border-[#3B82F6]/60 dark:hover:bg-[#1A2E4C] dark:hover:text-[#F8FAFC]"
            >
              <Shield className="h-3.5 w-3.5 opacity-80 pointer-events-none" />
              <span className="pointer-events-none sm:hidden">Admin</span>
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
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CFC3A9] bg-[#F8F4EA] text-[#4A4235] shadow-2xs transition-colors hover:border-[#B45309]/50 hover:text-[#B45309] dark:border-[#243B5A] dark:bg-[#13233A] dark:text-[#CBD5E1] dark:shadow-none dark:hover:border-[#3B82F6]/60 dark:hover:bg-[#1A2E4C] dark:hover:text-[#F8FAFC] cursor-pointer"
          >
            {state.theme === "dark" ? (
              <Sun className="h-4 w-4 pointer-events-none" />
            ) : (
              <Moon className="h-4 w-4 pointer-events-none" />
            )}
          </button>

          {/* Clean Circular Avatar (Uploaded photo OR unclipped initials) */}
          <Link
            href="/dashboard/settings"
            prefetch={true}
            title={displayName}
            data-testid="topbar-avatar-link"
            className="relative z-20 flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full ring-1 ring-[#C5B79A] transition-all hover:ring-[#B45309] dark:ring-[#2E4A73] dark:hover:ring-[#3B82F6] cursor-pointer"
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
              <span className="pointer-events-none flex h-full w-full items-center justify-center bg-[#B45309] text-[11px] font-semibold leading-none tracking-tight text-[#FDFBF7] dark:bg-[#2563EB] dark:text-[#F8FAFC]">
                {initials}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={handleSignOut}
            title={t.signOut}
            aria-label={t.signOut}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#786D5B] transition-colors hover:bg-rose-700/10 hover:text-rose-700 dark:text-[#8BA0BD] dark:hover:bg-rose-500/15 dark:hover:text-rose-400 cursor-pointer"
          >
            <LogOut className="h-4 w-4 pointer-events-none" />
          </button>
        </div>
      </header>

      {/* =====================================================================
          WORKSPACE BODY: FLUID LEFT SIDEBAR + SINGLE FLUID ROUNDED MAIN CANVAS
          ===================================================================== */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <aside
          className={cn(
            "hidden h-full shrink-0 overflow-hidden border-r border-[#D4C9B0] bg-[#E6DEC8] transition-all duration-200 ease-out lg:block dark:border-[#1B2E48] dark:bg-[#0A1525]",
            collapsed ? "w-[68px]" : "w-[240px]"
          )}
        >
          <Sidebar collapsed={collapsed} isAdmin={showAdminLink} />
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
                className="relative z-10 h-full w-[256px] overflow-hidden border-r border-[#D4C9B0] bg-[#E6DEC8] dark:border-[#1B2E48] dark:bg-[#0A1525]"
              >
                <Sidebar
                  isMobile
                  isAdmin={showAdminLink}
                  onCloseMobile={() => setMobileOpen(false)}
                />
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* SINGLE FLUID ROUNDED MAIN CANVAS (#EFE8D8 Light / #0D1B2E Dark) */}
        <main className="mx-2 my-2 flex-1 min-w-0 min-h-0 overflow-y-auto rounded-2xl border border-[#D4C9B0] bg-[#EFE8D8] text-[#1E1A14] transition-all duration-200 lg:mx-2.5 lg:my-2.5 dark:border-[#1E324D] dark:bg-[#0D1B2E] dark:text-[#F8FAFC]">
          <div className="w-full px-4 py-5 sm:px-6 sm:py-7 lg:px-8 xl:px-10">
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
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -8 }}
              transition={{ duration: 0.14 }}
              className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[#DCD2BC] bg-[#F8F4EA] text-[#1E1A14] shadow-2xl dark:border-[#243B5A] dark:bg-[#13233A] dark:text-[#F8FAFC]"
            >
              <div className="flex items-center gap-2.5 border-b border-[#DCD2BC] bg-[#F3EDE0] px-4 py-3 dark:border-[#243B5A] dark:bg-[#091322]">
                <Search className="h-4 w-4 text-[#786D5B] dark:text-[#8BA0BD]" />
                <input
                  type="text"
                  autoFocus
                  value={cmdQuery}
                  onChange={(e) => setCmdQuery(e.target.value)}
                  placeholder="Bo'lim yoki mock test qidiring..."
                  className="flex-1 bg-transparent text-sm text-[#1E1A14] placeholder:text-[#786D5B] focus:outline-none dark:text-[#F8FAFC] dark:placeholder:text-[#8BA0BD]"
                />
                <button
                  type="button"
                  onClick={() => setCmdOpen(false)}
                  className="rounded-md p-1 text-[#786D5B] hover:bg-[#E6DEC8] hover:text-[#1E1A14] dark:text-[#8BA0BD] dark:hover:bg-[#1A2E4C] dark:hover:text-[#F8FAFC] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto p-2">
                {quickItems.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#786D5B] dark:text-[#8BA0BD]">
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
                        className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[#4A4235] transition-colors hover:bg-[#EFE8D8] hover:text-[#1E1A14] dark:text-[#CBD5E1] dark:hover:bg-[#1A2E4C] dark:hover:text-[#F8FAFC] cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 text-[#786D5B] dark:text-[#8BA0BD]" />
                          <span>{item.label}</span>
                        </span>
                        <span className="flex items-center gap-2 text-[11px] text-[#786D5B] dark:text-[#8BA0BD]">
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
