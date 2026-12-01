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

  // Global ⌘K / Ctrl+K shortcut for Quick-Jump Command Palette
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
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#09090B] text-white">
      {/* =====================================================================
          OBSIDIAN DESKTOP TOP BAR (52px)
          ===================================================================== */}
      <header className="flex h-[52px] shrink-0 items-center justify-between gap-3 bg-[#09090B] px-3 sm:px-4">
        {/* Left: Brand + Sidebar Toggle */}
        <div className="flex items-center gap-2.5 lg:w-[228px]">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white lg:hidden cursor-pointer"
          >
            <Menu className="h-4 w-4 pointer-events-none" />
          </button>

          <BrandLogo onDark href="/dashboard" />

          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            title={collapsed ? t.expand : t.collapse}
            className="ml-auto hidden h-7 w-7 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-200 lg:flex cursor-pointer"
          >
            <PanelLeft className="h-4 w-4 pointer-events-none" />
          </button>
        </div>

        {/* Center: Pill Search / Quick-Jump Trigger (⌘K) */}
        <div className="flex flex-1 justify-center px-2">
          <button
            type="button"
            onClick={() => {
              setCmdQuery("");
              setCmdOpen(true);
            }}
            className="flex h-8 w-full max-w-[380px] items-center justify-between gap-2 rounded-full border border-[#27272A] bg-[#141417] px-3.5 text-xs text-zinc-400 transition-colors hover:border-zinc-600 hover:text-zinc-200 cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 truncate pointer-events-none">
              <Search className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
              <span className="truncate">Qidirish yoki tezkor o&apos;tish...</span>
            </span>
            <kbd className="pointer-events-none hidden shrink-0 rounded bg-white/[0.06] px-1.5 py-0.5 font-sans text-[10px] font-medium text-zinc-400 sm:inline-block">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Right: Admin Panel + Light/Dark Switcher + Circular Avatar + Sign Out */}
        <div className="flex items-center gap-2">
          {showAdminLink && (
            <Link
              href="/admin"
              prefetch={true}
              data-testid="topbar-admin-link"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#141417] px-2.5 text-xs font-medium text-zinc-300 transition-colors hover:border-white/[0.16] hover:bg-[#1C1C21] hover:text-white"
            >
              <Shield className="h-3.5 w-3.5 text-zinc-400 pointer-events-none" />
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
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#141417] text-zinc-400 transition-colors hover:border-white/[0.16] hover:bg-[#1C1C21] hover:text-white cursor-pointer"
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
            className="relative z-20 flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full ring-1 ring-white/15 transition-all hover:ring-blue-400/70 cursor-pointer"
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
              <span className="pointer-events-none flex h-full w-full items-center justify-center bg-blue-600 text-[11px] font-semibold text-white">
                {initials || "C"}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={handleSignOut}
            title={t.signOut}
            aria-label={t.signOut}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-rose-400 cursor-pointer"
          >
            <LogOut className="h-4 w-4 pointer-events-none" />
          </button>
        </div>
      </header>

      {/* =====================================================================
          WORKSPACE BODY: LEFT 240px SIDEBAR + SINGLE ROUNDED MAIN CANVAS
          ===================================================================== */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Desktop 240px Matte Black Sidebar */}
        <aside
          className={cn(
            "hidden h-full shrink-0 overflow-hidden bg-[#09090B] transition-[width] duration-200 lg:block",
            collapsed ? "w-[64px]" : "w-[240px]"
          )}
        >
          <Sidebar collapsed={collapsed} />
        </aside>

        {/* Mobile Slide-Over Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/65 backdrop-blur-xs"
                onClick={() => setMobileOpen(false)}
              />
              <motion.aside
                initial={{ opacity: 0, x: -24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                className="relative z-10 h-full w-[256px] overflow-hidden border-r border-white/[0.08] bg-[#09090B]"
              >
                <Sidebar
                  isMobile
                  onCloseMobile={() => setMobileOpen(false)}
                />
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* SINGLE WIDE ROUNDED MAIN WORKSPACE CANVAS (NO right Hilo split-panel!) */}
        <main className="mx-2 mb-2 flex-1 min-w-0 min-h-0 overflow-y-auto rounded-2xl border border-zinc-200/80 bg-white text-zinc-950 transition-colors duration-200 lg:ml-0 lg:mr-2.5 lg:mb-2.5 dark:border-white/[0.08] dark:bg-[#111114] dark:text-zinc-50">
          <div className="mx-auto w-full max-w-6xl px-5 py-6 sm:px-8 sm:py-8">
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
              className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: -8 }}
              transition={{ duration: 0.14 }}
              className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-white/[0.1] bg-[#141417] text-zinc-100 shadow-2xl"
            >
              <div className="flex items-center gap-2.5 border-b border-white/[0.08] px-4 py-3">
                <Search className="h-4 w-4 text-zinc-500" />
                <input
                  type="text"
                  autoFocus
                  value={cmdQuery}
                  onChange={(e) => setCmdQuery(e.target.value)}
                  placeholder="Bo'lim yoki mock test qidiring (masalan: Test 1, Writing)..."
                  className="flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setCmdOpen(false)}
                  className="rounded-md p-1 text-zinc-500 hover:bg-white/[0.06] hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto p-2">
                {quickItems.length === 0 ? (
                  <div className="py-8 text-center text-xs text-zinc-500">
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
                        className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-zinc-200 transition-colors hover:bg-[#1C1C21] hover:text-white cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 text-zinc-400" />
                          <span>{item.label}</span>
                        </span>
                        <span className="flex items-center gap-2 text-[11px] text-zinc-500">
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
