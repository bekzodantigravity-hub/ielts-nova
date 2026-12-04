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
  PanelLeft,
  PenTool,
  Search,
  Settings,
  Shield,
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
import { DesignThemeControls } from "@/components/design-theme-picker";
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
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[var(--lt-shell)] text-[var(--lt-text)] transition-colors duration-200 dark:bg-[var(--dt-shell)] dark:text-[var(--dt-text)]">
      {/* =====================================================================
          DESKTOP TOP BAR (52px) — Warm Sand #E6DEC8 Light / Deep Navy #0A1525 Dark
          ===================================================================== */}
      <header className="flex h-[52px] shrink-0 items-center justify-between gap-2 border-b border-[var(--lt-border-shell)] bg-[var(--lt-shell)] px-3 sm:gap-3 sm:px-4 dark:border-[var(--dt-border-shell)] dark:bg-[var(--dt-shell)]">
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
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--lt-text-2)] transition-colors hover:bg-[var(--lt-elevated)]/80 hover:text-[var(--lt-text)] lg:hidden dark:text-[var(--dt-muted)] dark:hover:bg-[var(--dt-elevated)] dark:hover:text-[var(--dt-text)] cursor-pointer"
          >
            <Menu className="h-4 w-4 pointer-events-none" />
          </button>

          <BrandLogo href="/dashboard" />

          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            title={collapsed ? t.expand : t.collapse}
            aria-label={collapsed ? t.expand : t.collapse}
            className="ml-auto hidden h-7 w-7 items-center justify-center rounded-md text-[var(--lt-muted)] transition-all duration-200 hover:bg-[var(--lt-elevated)]/80 hover:text-[var(--lt-text)] lg:flex dark:text-[var(--dt-muted)] dark:hover:bg-[var(--dt-elevated)] dark:hover:text-[var(--dt-text)] cursor-pointer"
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
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--lt-border-well)] bg-[var(--lt-well)] text-[var(--lt-muted)] shadow-2xs transition-colors hover:border-[var(--lt-accent)]/60 hover:text-[var(--lt-text)] md:w-full md:max-w-[420px] md:justify-between md:gap-2 md:rounded-full md:px-3.5 md:text-xs dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-muted)] dark:shadow-none dark:hover:border-[var(--dt-accent-hover)] dark:hover:text-[var(--dt-text)] cursor-pointer"
          >
            <span className="inline-flex min-w-0 items-center gap-2 truncate pointer-events-none">
              <Search className="h-3.5 w-3.5 shrink-0 opacity-75" />
              <span className="hidden truncate md:inline">
                Qidirish yoki tezkor o&apos;tish...
              </span>
            </span>
            <kbd className="pointer-events-none hidden shrink-0 rounded bg-[var(--lt-shell)] px-1.5 py-0.5 font-sans text-[10px] font-medium text-[var(--lt-text-2)] md:inline-block dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text-2)]">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Right: Admin Panel + Theme Controls + Circular Avatar + Sign Out */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {showAdminLink && (
            <Link
              href="/admin"
              prefetch={true}
              data-testid="topbar-admin-link"
              title="Admin Panel"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--lt-border-well)] bg-[var(--lt-surface)] px-2 text-xs font-medium text-[var(--lt-text-2)] shadow-2xs transition-colors hover:border-[var(--lt-accent)]/60 hover:bg-[var(--lt-well)] hover:text-[var(--lt-text)] sm:px-2.5 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text-2)] dark:shadow-none dark:hover:border-[var(--dt-accent-hover)] dark:hover:bg-[var(--dt-elevated)] dark:hover:text-[var(--dt-text)]"
            >
              <Shield className="h-3.5 w-3.5 opacity-80 pointer-events-none" />
              <span className="pointer-events-none hidden min-[420px]:inline sm:hidden">
                Admin
              </span>
              <span className="pointer-events-none hidden sm:inline">
                Admin Panel
              </span>
            </Link>
          )}

          <DesignThemeControls
            lightLabel={t.lightMode}
            darkLabel={t.darkMode}
          />

          {/* Clean Circular Avatar (Uploaded photo OR unclipped initials) */}
          <Link
            href="/dashboard/settings"
            prefetch={true}
            title={displayName}
            data-testid="topbar-avatar-link"
            className="relative z-20 flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full ring-1 ring-[var(--lt-border-hover)] transition-all hover:ring-[var(--lt-accent)] dark:ring-[var(--dt-border-hover)] dark:hover:ring-[var(--dt-accent-hover)] cursor-pointer"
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
              <span className="pointer-events-none flex h-full w-full items-center justify-center bg-[var(--lt-accent)] text-[11px] font-semibold leading-none tracking-tight text-[var(--lt-accent-fg)] dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)]">
                {initials}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={handleSignOut}
            title={t.signOut}
            aria-label={t.signOut}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--lt-muted)] transition-colors hover:bg-rose-700/10 hover:text-rose-700 dark:text-[var(--dt-muted)] dark:hover:bg-rose-500/15 dark:hover:text-rose-400 cursor-pointer"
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
            "hidden h-full shrink-0 overflow-hidden border-r border-[var(--lt-border-shell)] bg-[var(--lt-shell)] transition-all duration-200 ease-out lg:block dark:border-[var(--dt-border-shell)] dark:bg-[var(--dt-shell)]",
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
                className="relative z-10 h-full w-[256px] overflow-hidden border-r border-[var(--lt-border-shell)] bg-[var(--lt-shell)] dark:border-[var(--dt-border-shell)] dark:bg-[var(--dt-shell)]"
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

        {/* SINGLE FLUID ROUNDED MAIN CANVAS */}
        <main className="nova-canvas mx-2 my-2 flex-1 min-w-0 min-h-0 overflow-y-auto rounded-2xl border border-[var(--lt-border-shell)] bg-[var(--lt-canvas)] text-[var(--lt-text)] transition-all duration-200 lg:mx-2.5 lg:my-2.5 dark:border-[var(--dt-border-canvas)] dark:bg-[var(--dt-canvas)] dark:text-[var(--dt-text)]">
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
              className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--lt-border-card)] bg-[var(--lt-surface)] text-[var(--lt-text)] shadow-2xl dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text)]"
            >
              <div className="flex items-center gap-2.5 border-b border-[var(--lt-border-card)] bg-[var(--lt-well)] px-4 py-3 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-well)]">
                <Search className="h-4 w-4 text-[var(--lt-muted)] dark:text-[var(--dt-muted)]" />
                <input
                  type="text"
                  autoFocus
                  value={cmdQuery}
                  onChange={(e) => setCmdQuery(e.target.value)}
                  placeholder="Bo'lim yoki mock test qidiring..."
                  className="flex-1 bg-transparent text-sm text-[var(--lt-text)] placeholder:text-[var(--lt-muted)] focus:outline-none dark:text-[var(--dt-text)] dark:placeholder:text-[var(--dt-muted)]"
                />
                <button
                  type="button"
                  onClick={() => setCmdOpen(false)}
                  className="rounded-md p-1 text-[var(--lt-muted)] hover:bg-[var(--lt-shell)] hover:text-[var(--lt-text)] dark:text-[var(--dt-muted)] dark:hover:bg-[var(--dt-elevated)] dark:hover:text-[var(--dt-text)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto p-2">
                {quickItems.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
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
                        className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[var(--lt-text-2)] transition-colors hover:bg-[var(--lt-canvas)] hover:text-[var(--lt-text)] dark:text-[var(--dt-text-2)] dark:hover:bg-[var(--dt-elevated)] dark:hover:text-[var(--dt-text)] cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 text-[var(--lt-muted)] dark:text-[var(--dt-muted)]" />
                          <span>{item.label}</span>
                        </span>
                        <span className="flex items-center gap-2 text-[11px] text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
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
