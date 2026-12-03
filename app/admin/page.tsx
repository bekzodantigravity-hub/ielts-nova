"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ClipboardList,
  Crown,
  Edit3,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  Moon,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Trophy,
  User,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminMockExamsTab } from "@/components/admin/admin-mock-exams-tab";
import { AdminMockResultsTab } from "@/components/admin/admin-mock-results-tab";
import { AdminPracticeBuilderTab } from "@/components/admin/admin-practice-builder-tab";
import { BrandLogo } from "@/components/brand";
import {
  type AdminUserRow,
  clearAdminSession,
  deleteLocalAdminUser,
  getLocalAdminUsers,
  type PlanType,
  saveLocalAdminUsers,
  upsertLocalAdminUser,
} from "@/lib/admin-local-store";
import {
  ADMIN_SESSION_COOKIE_NAME,
  isAdminEmail,
} from "@/lib/auth-token";
import { getArchivedSubmissions } from "@/lib/exam-results-store";
import { getArchivedPracticeTests } from "@/lib/practice-local-store";
import { actions, useAppState } from "@/lib/store";
import { cn } from "@/lib/utils";

const PLANS: PlanType[] = ["free", "pro", "elite"];

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 8000
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
    });
  } finally {
    clearTimeout(id);
  }
}

export default function AdminPanelPage() {
  const appState = useAppState();
  const [mounted, setMounted] = useState(false);

  // Admin auth state
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [activeSection, setActiveSection] = useState<
    "mock_exams" | "practice_tests" | "mock_results" | "users"
  >("mock_exams");

  // Login form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Users management state
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [planFilter, setPlanFilter] = useState<"all" | PlanType | "admin">("all");
  const [showAllPasswords, setShowAllPasswords] = useState(true);
  const [visiblePassMap, setVisiblePassMap] = useState<Record<string, boolean>>({});
  const [updatingEmail, setUpdatingEmail] = useState<string | null>(null);
  const [confirmDeleteEmail, setConfirmDeleteEmail] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Create / Edit User Modal state
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editOriginalEmail, setEditOriginalEmail] = useState("");
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPassword, setFormPassword] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formPlan, setFormPlan] = useState<PlanType>("free");
  const [formRole, setFormRole] = useState<"user" | "admin">("user");
  const [formTargetBand, setFormTargetBand] = useState<number>(7.5);
  const [modalSaving, setModalSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const showToast = useCallback((type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const res = await fetchWithTimeout("/api/admin/users", {}, 8000);
      if (res.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          users?: AdminUserRow[];
        };
        if (data.ok && Array.isArray(data.users)) {
          saveLocalAdminUsers(data.users);
          setUsers(data.users);
          return;
        }
      }
      setUsers(getLocalAdminUsers());
    } catch {
      setUsers(getLocalAdminUsers());
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  // Verify admin session on load (1-click automatic access for ANY logged-in user with Admin role)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetchWithTimeout("/api/admin/session", {}, 4000);
        const data = (await res.json()) as {
          authenticated?: boolean;
          admin?: { email: string; name?: string; role?: "admin" } | null;
        };
        if (!cancelled && data.authenticated && data.admin) {
          setAuthenticated(true);
          setAdminEmail(data.admin.email);
          void fetchUsers();
        } else if (!cancelled) {
          clearAdminSession();
          setAuthenticated(false);
        }
      } catch {
        if (!cancelled) {
          setAuthenticated(false);
        }
      } finally {
        if (!cancelled) {
          setCheckingAuth(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchUsers]);

  // Auto-backup any locally archived /exam results & custom practice tests to Cloud Blob as soon as admin opens /admin
  useEffect(() => {
    if (!authenticated) return;
    try {
      const archivedResults = getArchivedSubmissions();
      if (archivedResults.length > 0) {
        void fetch("/api/admin/exams/results", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            action: "sync",
            submissions: archivedResults,
          }),
        }).catch(() => {});
      }
      const archivedTests = getArchivedPracticeTests();
      if (archivedTests.length > 0) {
        void fetch("/api/admin/practice-tests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            action: "sync",
            tests: archivedTests,
          }),
        }).catch(() => {});
      }
    } catch {}
  }, [authenticated]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);
    try {
      const cleanLogin = loginEmail.trim().toLowerCase();
      const cleanPass = loginPassword.trim();

      if (!cleanLogin || !cleanPass) {
        throw new Error("Login va parolni kiriting.");
      }

      const res = await fetchWithTimeout(
        "/api/admin/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: cleanLogin,
            password: cleanPass,
          }),
        },
        6000
      );
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        admin?: { email: string; name: string };
        error?: string;
      };

      if (!res.ok || !data.ok || !data.admin) {
        throw new Error(
          data.error ||
            "Login yoki parol noto'g'ri, yoki bu hisobda Admin huquqi yo'q!"
        );
      }

      setAuthenticated(true);
      setAdminEmail(data.admin.email);
      setLoginPassword("");
      await fetchUsers();
    } catch (err) {
      const rawMsg =
        err instanceof Error ? err.message : "Login yoki parol noto'g'ri!";
      setLoginError(
        rawMsg.toLowerCase().includes("fetch")
          ? "Server bilan aloqa uzildi. Qaytadan urinib ko'ring."
          : rawMsg
      );
    } finally {
      setLoginLoading(false);
    }
  };

  const handleAdminLogout = async () => {
    clearAdminSession();
    try {
      document.cookie = `${ADMIN_SESSION_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
    } catch {}
    try {
      await fetchWithTimeout("/api/admin/logout", { method: "POST" }, 2000);
    } catch {}
    setAuthenticated(false);
    setUsers([]);
  };

  // Instant 1-click plan update
  const handleQuickPlanChange = async (userEmail: string, nextPlan: PlanType) => {
    const targetUser = users.find((x) => x.email === userEmail);
    setUpdatingEmail(userEmail);
    try {
      const nextList = upsertLocalAdminUser({
        email: userEmail,
        plan: nextPlan,
      });
      setUsers(nextList);

      try {
        await fetchWithTimeout(
          "/api/admin/users",
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              originalEmail: userEmail,
              name: targetUser?.name,
              password: targetUser?.password || undefined,
              phone: targetUser?.phone || undefined,
              role: targetUser?.role,
              plan: nextPlan,
            }),
          },
          3000
        );
      } catch {}

      showToast(
        "ok",
        `${userEmail} paketi ${nextPlan.toUpperCase()} ga o'zgartirildi!`
      );
    } catch (err) {
      showToast(
        "err",
        err instanceof Error ? err.message : "Paketni yangilashda xatolik."
      );
    } finally {
      setUpdatingEmail(null);
    }
  };

  // Instant 1-click Admin role toggle (right next to Free / Pro / Elite)
  const handleToggleAdminRole = async (u: AdminUserRow) => {
    if (u.isPrimaryAdmin || (await isAdminEmail(u.email))) {
      showToast("err", "Asosiy admin huquqini olib tashlab bo'lmaydi.");
      return;
    }
    const nextRole: "user" | "admin" = u.role === "admin" ? "user" : "admin";
    setUpdatingEmail(u.email);
    try {
      const res = await fetchWithTimeout(
        "/api/admin/users",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            originalEmail: u.email,
            name: u.name,
            password: u.password || undefined,
            phone: u.phone || undefined,
            plan: u.plan,
            role: nextRole,
          }),
        },
        4000
      );
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Admin huquqini yangilab bo'lmadi.");
      }

      const nextList = upsertLocalAdminUser({
        email: u.email,
        role: nextRole,
      });
      setUsers(nextList);

      showToast(
        "ok",
        nextRole === "admin"
          ? `${u.email} ga ADMIN huquqi berildi! Endi o'z login-paroli bilan Admin Panelga to'g'ridan-to'g'ri kira oladi.`
          : `${u.email} dan ADMIN huquqi olib tashlandi.`
      );
    } catch (err) {
      showToast(
        "err",
        err instanceof Error ? err.message : "Huquqni yangilashda xatolik."
      );
    } finally {
      setUpdatingEmail(null);
    }
  };

  const openCreateModal = () => {
    setModalMode("create");
    setEditOriginalEmail("");
    setFormName("");
    setFormEmail("");
    setFormPassword("");
    setFormPhone("+998 ");
    setFormPlan("free");
    setFormRole("user");
    setFormTargetBand(7.5);
    setModalError(null);
  };

  const openEditModal = (u: AdminUserRow) => {
    setModalMode("edit");
    setEditOriginalEmail(u.email);
    setFormName(u.name);
    setFormEmail(u.email);
    setFormPassword(u.password || "");
    setFormPhone(u.phone || "");
    setFormPlan(u.plan);
    setFormRole(u.role === "admin" ? "admin" : "user");
    setFormTargetBand(u.targetBand || 7.5);
    setModalError(null);
  };

  const handleModalSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setModalSaving(true);

    try {
      const cleanName = formName.trim();
      const cleanEmail = formEmail.trim().toLowerCase();
      const cleanPassword = formPassword.trim();
      const cleanPhone = formPhone.trim();

      if (!cleanEmail || !cleanEmail.includes("@")) {
        throw new Error("To'g'ri email manzilini kiriting.");
      }
      if (!cleanName) {
        throw new Error("Foydalanuvchi ism-familiyasini kiriting.");
      }
      if (modalMode === "create" && cleanPassword.length < 4) {
        throw new Error("Parol kamida 4 ta belgidan iborat bo'lsin.");
      }

      const role: "user" | "admin" =
        (await isAdminEmail(cleanEmail)) || formRole === "admin"
          ? "admin"
          : "user";

      if (modalMode === "create") {
        const res = await fetchWithTimeout(
          "/api/admin/users",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: cleanName,
              email: cleanEmail,
              password: cleanPassword,
              phone: cleanPhone,
              plan: formPlan,
              role,
              targetBand: formTargetBand,
            }),
          },
          4000
        );
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
        };
        if (!res.ok || !data.ok) {
          throw new Error(data.error || "Yangi foydalanuvchi yaratib bo'lmadi.");
        }

        const nextList = upsertLocalAdminUser({
          name: cleanName,
          email: cleanEmail,
          password: cleanPassword,
          phone: cleanPhone,
          plan: formPlan,
          role,
          targetBand: formTargetBand,
        });
        setUsers(nextList);

        showToast("ok", "Yangi foydalanuvchi muvaffaqiyatli qo'shildi!");
      } else if (modalMode === "edit") {
        const res = await fetchWithTimeout(
          "/api/admin/users",
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              originalEmail: editOriginalEmail,
              name: cleanName,
              email: cleanEmail,
              password: cleanPassword,
              phone: cleanPhone,
              plan: formPlan,
              role,
              targetBand: formTargetBand,
            }),
          },
          4000
        );
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
        };
        if (!res.ok || !data.ok) {
          throw new Error(data.error || "Foydalanuvchini yangilab bo'lmadi.");
        }

        const nextList = upsertLocalAdminUser(
          {
            name: cleanName,
            email: cleanEmail,
            password: cleanPassword,
            phone: cleanPhone,
            plan: formPlan,
            role,
            targetBand: formTargetBand,
          },
          editOriginalEmail
        );
        setUsers(nextList);

        showToast("ok", "Foydalanuvchi ma'lumotlari saqlandi!");
      }

      setModalMode(null);
      void fetchUsers();
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : "Saqlashda xatolik yuz berdi."
      );
    } finally {
      setModalSaving(false);
    }
  };

  const handleDeleteUser = async (email: string) => {
    setUpdatingEmail(email);
    try {
      if (await isAdminEmail(email)) {
        throw new Error("Asosiy admin hisobini o'chirib bo'lmaydi.");
      }
      const nextList = deleteLocalAdminUser(email);
      setUsers(nextList);
      setConfirmDeleteEmail(null);

      try {
        await fetchWithTimeout(
          "/api/admin/users",
          {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
          },
          3000
        );
      } catch {}

      showToast("ok", `${email} o'chirildi.`);
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "O'chirib bo'lmadi.");
    } finally {
      setUpdatingEmail(null);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (planFilter === "admin" && u.role !== "admin") return false;
      if (
        planFilter !== "all" &&
        planFilter !== "admin" &&
        u.plan !== planFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.phone || "").toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery, planFilter]);

  const stats = useMemo(() => {
    let free = 0;
    let pro = 0;
    let elite = 0;
    let admins = 0;
    for (const u of users) {
      if (u.plan === "pro") pro += 1;
      else if (u.plan === "elite") elite += 1;
      else free += 1;
      if (u.role === "admin") admins += 1;
    }
    return { total: users.length, free, pro, elite, admins };
  }, [users]);

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#E6DEC8] dark:bg-[#0A1525]">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-[#786D5B] dark:text-[#8BA0BD]">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#DCD2BC] border-t-transparent" />
          <span>Shaxsiy Adminlar paneli tekshirilmoqda...</span>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ADMIN LOGIN GATE
  // =========================================================================
  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A1525] px-4 py-10 text-zinc-100">
        <div className="w-full max-w-md">
          <div className="mb-5 flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#0D1B2E] px-3 py-1.5 text-xs font-semibold text-slate-400 hover:border-zinc-600 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Bosh sahifaga</span>
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-[#0D1B2E] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-slate-400">
              <Shield className="h-3.5 w-3.5" />
              SHAXSIY ADMINLAR
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[#0D1B2E] shadow-2xl">
            <div className="p-7">
              <div className="mb-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-700 bg-[#13233A] text-white">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h1 className="mt-4 text-xl font-bold tracking-tight text-white">
                  Shaxsiy Adminlar Paneli
                </h1>
                <p className="mt-1.5 text-xs text-slate-400">
                  Admin panelga kirish uchun login va parolingizni kiriting.
                </p>
              </div>

              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300">
                    Login
                  </label>
                  <div className="relative mt-1.5">
                    <User className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-[#786D5B]" />
                    <input
                      type="text"
                      data-testid="admin-login-email"
                      required
                      autoFocus
                      autoComplete="username"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="Login"
                      className="w-full rounded-lg border border-zinc-800 bg-[#13233A] py-3 pr-4 pl-10 text-sm font-medium text-white placeholder:text-[#4A4235] focus:border-zinc-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300">
                    Parol
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-[#786D5B]" />
                    <input
                      type={showLoginPass ? "text" : "password"}
                      data-testid="admin-login-password"
                      required
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Parol"
                      className="w-full rounded-lg border border-zinc-800 bg-[#13233A] py-3 pr-10 pl-10 text-sm font-medium text-white placeholder:text-[#4A4235] focus:border-zinc-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPass((v) => !v)}
                      className="absolute top-3 right-3 text-slate-400 hover:text-zinc-200 cursor-pointer"
                    >
                      {showLoginPass ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {loginError && (
                  <div
                    data-testid="admin-login-error"
                    className="flex items-start gap-2 rounded-lg border border-red-900/70 bg-red-950/30 p-3 text-xs font-medium text-red-300"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{loginError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  data-testid="admin-login-submit"
                  disabled={loginLoading}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#B45309] text-white dark:bg-[#2563EB] dark:text-white px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-black/10 transition-colors hover:bg-[#33312E] disabled:opacity-60"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>
                    {loginLoading ? "Tekshirilmoqda..." : "Admin panelga kirish"}
                  </span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // AUTHENTICATED ADMIN DASHBOARD
  // =========================================================================
  return (
    <div className="dark min-h-screen bg-[#0A1525] text-zinc-100">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className={cn(
              "fixed top-20 right-5 z-50 flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-bold shadow-xl backdrop-blur-md",
              toast.type === "ok"
                ? "border-zinc-700 bg-[#F8F4EA] text-[#1E1A14]"
                : "border-red-800 bg-red-950 text-red-200"
            )}
          >
            {toast.type === "ok" ? (
              <Check className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Sticky Serious Dark Admin Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-800 bg-[#0D1B2E]/95 px-4 py-3 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandLogo href="/dashboard" subtitle="CDI ADMIN" />
            <span className="hidden items-center gap-1.5 rounded border border-zinc-700 bg-[#13233A] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-300 sm:inline-flex">
              <ShieldCheck className="h-3 w-3" />
              PROCTOR &amp; ADMIN
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden rounded-md border border-zinc-800 bg-[#13233A] px-2.5 py-1.5 font-mono text-[11px] font-medium text-slate-400 md:inline">
              {adminEmail}
            </span>

            <Link
              href="/exam"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#13233A] px-3 text-xs font-semibold text-zinc-200 hover:border-zinc-500 hover:text-white"
            >
              <ClipboardList className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">/exam Zali</span>
            </Link>

            <Link
              href="/dashboard"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#13233A] px-3 text-xs font-semibold text-zinc-300 hover:border-zinc-600 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Kabinet</span>
            </Link>

            <button
              type="button"
              data-testid="admin-logout-btn"
              onClick={() => void handleAdminLogout()}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#13233A] px-3 text-xs font-semibold text-zinc-300 hover:border-red-800 hover:bg-red-950/40 hover:text-red-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Chiqish</span>
            </button>
          </div>
        </div>

        {/* Admin Section Tabs */}
        <div className="mx-auto mt-3 flex max-w-7xl flex-wrap items-center gap-2 border-t border-zinc-800/80 pt-3">
          <button
            type="button"
            data-testid="admin-tab-mock-exams"
            onClick={() => setActiveSection("mock_exams")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition",
              activeSection === "mock_exams"
                ? "bg-[#F8F4EA] text-[#1E1A14]"
                : "border border-zinc-800 bg-[#13233A] text-slate-400 hover:border-zinc-600 hover:text-white"
            )}
          >
            <ClipboardList className="h-3.5 w-3.5" />
            <span>Mock Exams (/exam)</span>
          </button>

          <button
            type="button"
            data-testid="admin-tab-practice-tests"
            onClick={() => setActiveSection("practice_tests")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition",
              activeSection === "practice_tests"
                ? "bg-[#F8F4EA] text-[#1E1A14]"
                : "border border-zinc-800 bg-[#13233A] text-slate-400 hover:border-zinc-600 hover:text-white"
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Oddiy Rejim Testlari</span>
          </button>

          <button
            type="button"
            data-testid="admin-tab-mock-results"
            onClick={() => setActiveSection("mock_results")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition",
              activeSection === "mock_results"
                ? "bg-[#F8F4EA] text-[#1E1A14]"
                : "border border-zinc-800 bg-[#13233A] text-slate-400 hover:border-zinc-600 hover:text-white"
            )}
          >
            <Trophy className="h-3.5 w-3.5" />
            <span>Mock Natijalari</span>
          </button>

          <button
            type="button"
            data-testid="admin-tab-users"
            onClick={() => setActiveSection("users")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition",
              activeSection === "users"
                ? "bg-[#F8F4EA] text-[#1E1A14]"
                : "border border-zinc-800 bg-[#13233A] text-slate-400 hover:border-zinc-600 hover:text-white"
            )}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Foydalanuvchilar ({stats.total})</span>
          </button>
        </div>
      </header>

      {/* Main Admin Workspace */}
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {activeSection === "mock_exams" && (
          <AdminMockExamsTab onToast={showToast} />
        )}

        {activeSection === "practice_tests" && (
          <AdminPracticeBuilderTab onToast={showToast} />
        )}

        {activeSection === "mock_results" && (
          <AdminMockResultsTab onToast={showToast} />
        )}

        {activeSection === "users" && (
          <>
            {/* Title Row */}
            <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#1E1A14] sm:text-3xl dark:text-white">
              Shaxsiy Adminlar — Foydalanuvchilar Boshqaruvi
            </h1>
            <p className="mt-1 text-sm text-[#786D5B] dark:text-[#8BA0BD]">
              Saytga kirgan barcha foydalanuvchilarning ism-familiyasi, emaili, paroli, telefon raqami va paketlarini real vaqtda sozlang.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchUsers()}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#DCD2BC] bg-[#F8F4EA] px-3.5 text-xs font-bold text-[#4A4235] hover:border-zinc-400 dark:border-[#243B5A] dark:bg-[#13233A] dark:text-[#CBD5E1] cursor-pointer"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", loadingUsers && "animate-spin")} />
              <span>Yangilash</span>
            </button>
            <button
              type="button"
              data-testid="admin-add-user-btn"
              onClick={openCreateModal}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#B45309] text-white dark:bg-[#2563EB] dark:text-white px-4 text-xs font-bold text-white shadow-sm shadow-zinc-950/5 hover:bg-[#92400E] dark:hover:bg-[#3B82F6] dark:hover:bg-[#1A2E4C] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Foydalanuvchi qo&apos;shish</span>
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <div className="rounded-2xl border border-[#DCD2BC] bg-[#F8F4EA] p-4 shadow-2xs dark:border-[#243B5A] dark:bg-[#0D1B2E]">
            <div className="flex items-center justify-between text-xs font-semibold text-[#786D5B] dark:text-[#8BA0BD]">
              <span>Jami foydalanuvchilar</span>
              <Users className="h-4 w-4 text-[#B45309] dark:text-blue-400" />
            </div>
            <div
              data-testid="admin-stat-total"
              className="mt-2 font-mono text-3xl font-black text-[#1E1A14] dark:text-white"
            >
              {stats.total}
            </div>
          </div>

          <div className="rounded-2xl border border-[#DCD2BC] bg-[#F8F4EA] p-4 shadow-2xs dark:border-[#243B5A] dark:bg-[#0D1B2E]">
            <div className="flex items-center justify-between text-xs font-semibold text-[#786D5B] dark:text-[#8BA0BD]">
              <span>Free Paket</span>
              <User className="h-4 w-4 text-[#786D5B]" />
            </div>
            <div className="mt-2 font-mono text-3xl font-black text-[#4A4235] dark:text-[#CBD5E1]">
              {stats.free}
            </div>
          </div>

          <div className="rounded-2xl border border-[#DCD2BC] bg-[#F3EDE0] p-4 shadow-2xs dark:border-[#243B5A] dark:bg-[#091322]">
            <div className="flex items-center justify-between text-xs font-semibold text-[#1E1A14] dark:text-[#CBD5E1]">
              <span>Pro Paket</span>
              <Sparkles className="h-4 w-4 text-[#B45309] dark:text-blue-400" />
            </div>
            <div className="mt-2 font-mono text-3xl font-black text-[#1E1A14] dark:text-[#F8FAFC]">
              {stats.pro}
            </div>
          </div>

          <div className="rounded-2xl border border-amber-500/30 bg-amber-50/40 p-4 shadow-2xs dark:border-amber-800/50 dark:bg-amber-950/20">
            <div className="flex items-center justify-between text-xs font-semibold text-amber-800 dark:text-amber-300">
              <span>Elite Paket</span>
              <Crown className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="mt-2 font-mono text-3xl font-black text-amber-700 dark:text-amber-400">
              {stats.elite}
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-600/30 bg-emerald-500/10 p-4 shadow-2xs dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <div className="flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <span>Adminlar</span>
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div
              data-testid="admin-stat-admins"
              className="mt-2 font-mono text-3xl font-black text-emerald-700 dark:text-emerald-400"
            >
              {stats.admins}
            </div>
          </div>
        </div>

        {/* Search + Filters Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCD2BC] bg-[#F8F4EA] p-3.5 shadow-2xs dark:border-[#243B5A] dark:bg-[#0D1B2E]">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              data-testid="admin-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ism, email yoki telefon raqam bo'yicha qidirish..."
              className="w-full rounded-xl border border-[#DCD2BC] bg-[#F3EDE0] py-2 pr-4 pl-10 text-sm text-[#1E1A14] placeholder:text-slate-400 focus:border-[#B45309] dark:focus:border-[#2563EB] focus:bg-[#F8F4EA] focus:outline-none dark:border-[#243B5A] dark:bg-[#13233A] dark:text-[#F8FAFC]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(["all", "free", "pro", "elite", "admin"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPlanFilter(p)}
                className={cn(
                  "rounded-xl px-3 py-1.5 font-mono text-xs font-bold uppercase transition-colors cursor-pointer",
                  planFilter === p
                    ? p === "admin"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "bg-[#B45309] text-white dark:bg-[#2563EB] dark:text-white shadow-xs"
                    : "border border-[#DCD2BC] bg-[#F8F4EA] text-[#4A4235] hover:border-zinc-400 dark:border-[#243B5A] dark:bg-[#13233A] dark:text-[#8BA0BD]"
                )}
              >
                {p === "all" ? "Barchasi" : p === "admin" ? "Adminlar" : p}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setShowAllPasswords((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCD2BC] bg-[#F3EDE0] px-3 py-1.5 text-xs font-semibold text-[#4A4235] hover:border-zinc-400 dark:border-[#243B5A] dark:bg-[#13233A] dark:text-[#CBD5E1] cursor-pointer"
            >
              {showAllPasswords ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              <span>{showAllPasswords ? "Parollarni yashirish" : "Parollarni ko'rish"}</span>
            </button>
          </div>
        </div>

        {/* Users Table */}
        <div className="overflow-hidden rounded-2xl border border-[#DCD2BC] bg-[#F8F4EA] shadow-sm dark:border-[#243B5A] dark:bg-[#0D1B2E]">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#DCD2BC] bg-[#F3EDE0] font-mono text-[11px] font-bold uppercase tracking-wider text-[#786D5B] dark:border-[#243B5A] dark:bg-[#13233A] dark:text-[#8BA0BD]">
                  <th className="py-3.5 pr-3 pl-5">Foydalanuvchi</th>
                  <th className="px-4 py-3.5">Email &amp; Parol</th>
                  <th className="px-4 py-3.5">Telefon raqam</th>
                  <th className="px-4 py-3.5">Paket &amp; Admin Huquqi</th>
                  <th className="px-4 py-3.5">Sana</th>
                  <th className="py-3.5 pr-5 pl-3 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-12 text-center text-sm text-[#786D5B] dark:text-[#8BA0BD]"
                    >
                      Hech qanday foydalanuvchi topilmadi.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const passVisible = showAllPasswords || Boolean(visiblePassMap[u.email]);
                    const isBusy = updatingEmail === u.email;
                    const createdLabel = u.createdAt
                      ? new Date(u.createdAt).toLocaleDateString("uz-UZ", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })
                      : "—";

                    return (
                      <tr
                        key={u.email}
                        data-testid={`admin-user-row-${u.email}`}
                        className="transition-colors hover:bg-[#F3EDE0] dark:hover:bg-zinc-900/40"
                      >
                        {/* User Info */}
                        <td className="py-4 pr-3 pl-5 align-top">
                          <div className="flex items-start gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFE8D8] dark:bg-[#091322] font-mono text-sm font-black text-[#1E1A14] dark:bg-[#091322] dark:text-[#CBD5E1]">
                              {(u.name?.[0] || "U").toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 font-bold text-[#1E1A14] dark:text-[#F8FAFC]">
                                <span className="truncate">{u.name}</span>
                                {u.role === "admin" && (
                                  <span className="rounded bg-[#B45309] text-white dark:bg-[#2563EB] dark:text-white px-1.5 py-0.5 font-mono text-[9px] font-black text-white">
                                    ADMIN
                                  </span>
                                )}
                              </div>
                              <div className="mt-0.5 font-mono text-[11px] text-[#786D5B] dark:text-[#8BA0BD]">
                                Band maqsad: {u.targetBand.toFixed(1)} · Testlar: {u.attemptsCount}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Email & Password */}
                        <td className="px-4 py-4 align-top">
                          <div className="font-mono text-xs font-bold text-[#1E1A14] dark:text-[#F8FAFC]">
                            {u.email}
                          </div>
                          <div className="mt-1.5 flex items-center gap-2">
                            <span className="rounded-md border border-[#DCD2BC] bg-[#F3EDE0] px-2 py-0.5 font-mono text-[11px] text-[#4A4235] dark:border-[#243B5A] dark:bg-[#13233A] dark:text-[#CBD5E1]">
                              {u.password
                                ? passVisible
                                  ? u.password
                                  : "••••••••"
                                : "Parolsiz (eski)"}
                            </span>
                            {u.password && !showAllPasswords && (
                              <button
                                type="button"
                                onClick={() =>
                                  setVisiblePassMap((prev) => ({
                                    ...prev,
                                    [u.email]: !prev[u.email],
                                  }))
                                }
                                className="text-slate-400 hover:text-[#1E1A14] cursor-pointer"
                              >
                                {passVisible ? (
                                  <EyeOff className="h-3.5 w-3.5" />
                                ) : (
                                  <Eye className="h-3.5 w-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        </td>

                        {/* Phone */}
                        <td className="px-4 py-4 align-top">
                          {u.phone ? (
                            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-zinc-800 dark:text-[#CBD5E1]">
                              <Phone className="h-3.5 w-3.5 text-[#B45309] dark:text-blue-400" />
                              {u.phone}
                            </span>
                          ) : (
                            <span className="text-xs italic text-slate-400">
                              Kiritilmagan
                            </span>
                          )}
                        </td>

                        {/* Instant Package + Admin Role Switcher */}
                        <td className="px-4 py-4 align-top">
                          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#DCD2BC] bg-[#F3EDE0] p-0.5 dark:border-[#243B5A] dark:bg-[#13233A]">
                            {PLANS.map((p) => {
                              const active = u.plan === p;
                              return (
                                <button
                                  key={p}
                                  type="button"
                                  data-testid={`plan-btn-${u.email}-${p}`}
                                  disabled={isBusy}
                                  onClick={() =>
                                    !active && void handleQuickPlanChange(u.email, p)
                                  }
                                  className={cn(
                                    "rounded-lg px-2.5 py-1 font-mono text-[10px] font-extrabold uppercase transition-colors cursor-pointer disabled:opacity-50",
                                    active
                                      ? p === "elite"
                                        ? "bg-amber-500 text-white shadow-xs"
                                        : p === "pro"
                                          ? "bg-[#B45309] text-white dark:bg-[#2563EB] dark:text-white shadow-xs"
                                          : "bg-zinc-800 text-white dark:bg-slate-200 dark:text-[#0A1525]"
                                      : "text-[#786D5B] hover:text-[#1E1A14] dark:text-[#8BA0BD] dark:hover:text-zinc-100"
                                  )}
                                >
                                  {p}
                                </button>
                              );
                            })}

                            <span className="mx-0.5 h-4 w-px bg-[#CFC3A9] dark:bg-[#243B5A]" />

                            <button
                              type="button"
                              data-testid={`role-btn-${u.email}-admin`}
                              disabled={isBusy || Boolean(u.isPrimaryAdmin)}
                              onClick={() => void handleToggleAdminRole(u)}
                              title={
                                u.isPrimaryAdmin
                                  ? "Asosiy admin hisobi"
                                  : u.role === "admin"
                                    ? "Admin huquqini olib tashlash"
                                    : "Admin huquqini berish (1 klikda kirish)"
                              }
                              className={cn(
                                "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono text-[10px] font-extrabold uppercase transition-colors cursor-pointer disabled:cursor-not-allowed",
                                u.role === "admin"
                                  ? "bg-emerald-600 text-white shadow-xs hover:bg-emerald-700 disabled:opacity-85"
                                  : "text-[#786D5B] hover:bg-emerald-600/15 hover:text-emerald-700 dark:text-[#8BA0BD] dark:hover:bg-emerald-500/15 dark:hover:text-emerald-300"
                              )}
                            >
                              <ShieldCheck className="h-3 w-3" />
                              <span>ADMIN</span>
                            </button>
                          </div>
                        </td>

                        {/* Created Date */}
                        <td className="px-4 py-4 align-top font-mono text-xs text-[#786D5B] dark:text-[#8BA0BD]">
                          {createdLabel}
                        </td>

                        {/* Actions */}
                        <td className="py-4 pr-5 pl-3 text-right align-top">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              data-testid={`admin-edit-${u.email}`}
                              onClick={() => openEditModal(u)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#DCD2BC] bg-[#F8F4EA] px-2.5 py-1.5 text-xs font-semibold text-[#4A4235] hover:border-zinc-400 hover:text-[#1E1A14] dark:border-[#243B5A] dark:bg-[#13233A] dark:text-[#CBD5E1] cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>Tahrirlash</span>
                            </button>

                            {u.role !== "admin" && (
                              confirmDeleteEmail === u.email ? (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteUser(u.email)}
                                    className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
                                  >
                                    Ha
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteEmail(null)}
                                    className="rounded-lg border border-[#DCD2BC] px-2 py-1.5 text-xs font-semibold text-[#4A4235] dark:border-[#243B5A] dark:text-[#CBD5E1] cursor-pointer"
                                  >
                                    Yo&apos;q
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteEmail(u.email)}
                                  title="O'chirish"
                                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#DCD2BC] text-slate-400 hover:border-red-300 hover:bg-red-50 hover:text-red-600 dark:border-[#243B5A] dark:hover:border-red-900 dark:hover:bg-red-950/40 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
          </>
        )}
      </main>

      {/* =====================================================================
          CREATE / EDIT USER MODAL
         ===================================================================== */}
      <AnimatePresence>
        {modalMode && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalMode(null)}
              className="fixed inset-0 bg-zinc-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-[#DCD2BC] bg-[#F8F4EA] shadow-2xl dark:border-[#243B5A] dark:bg-[#0D1B2E]"
            >
              <div className="flex items-center justify-between border-b border-[#DCD2BC] px-6 py-4 dark:border-[#243B5A]">
                <h2 className="text-base font-extrabold text-[#1E1A14] dark:text-white">
                  {modalMode === "create"
                    ? "Yangi foydalanuvchi qo'shish"
                    : "Foydalanuvchini tahrirlash"}
                </h2>
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-[#EFE8D8] dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleModalSave} className="space-y-4 p-6">
                <div>
                  <label className="block text-xs font-bold text-[#4A4235] dark:text-[#CBD5E1]">
                    Ism va familiya *
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Sardor Alimov"
                    className="mt-1.5 w-full rounded-xl border border-[#DCD2BC] bg-[#F8F4EA] px-3.5 py-2.5 text-sm font-semibold text-[#1E1A14] focus:border-[#B45309] dark:focus:border-[#2563EB] focus:outline-none dark:border-[#243B5A] dark:bg-[#13233A] dark:text-[#F8FAFC]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#4A4235] dark:text-[#CBD5E1]">
                    Elektron pochta (Email) *
                  </label>
                  <input
                    type="email"
                    required
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="user@gmail.com"
                    className="mt-1.5 w-full rounded-xl border border-[#DCD2BC] bg-[#F8F4EA] px-3.5 py-2.5 font-mono text-sm text-[#1E1A14] focus:border-[#B45309] dark:focus:border-[#2563EB] focus:outline-none dark:border-[#243B5A] dark:bg-[#13233A] dark:text-[#F8FAFC]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#4A4235] dark:text-[#CBD5E1]">
                    Parol {modalMode === "create" ? "*" : "(o'zgartirish uchun yozing)"}
                  </label>
                  <input
                    type="text"
                    required={modalMode === "create"}
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    placeholder="Parol"
                    className="mt-1.5 w-full rounded-xl border border-[#DCD2BC] bg-[#F8F4EA] px-3.5 py-2.5 font-mono text-sm text-[#1E1A14] focus:border-[#B45309] dark:focus:border-[#2563EB] focus:outline-none dark:border-[#243B5A] dark:bg-[#13233A] dark:text-[#F8FAFC]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#4A4235] dark:text-[#CBD5E1]">
                    Telefon raqam
                  </label>
                  <input
                    type="tel"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="+998 90 123 45 67"
                    className="mt-1.5 w-full rounded-xl border border-[#DCD2BC] bg-[#F8F4EA] px-3.5 py-2.5 font-mono text-sm text-[#1E1A14] focus:border-[#B45309] dark:focus:border-[#2563EB] focus:outline-none dark:border-[#243B5A] dark:bg-[#13233A] dark:text-[#F8FAFC]"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#4A4235] dark:text-[#CBD5E1]">
                      Paket (Tarif)
                    </label>
                    <select
                      value={formPlan}
                      onChange={(e) => setFormPlan(e.target.value as PlanType)}
                      className="mt-1.5 w-full rounded-xl border border-[#DCD2BC] bg-[#F8F4EA] px-3 py-2.5 font-mono text-sm font-bold text-[#1E1A14] focus:border-[#B45309] dark:focus:border-[#2563EB] focus:outline-none dark:border-[#243B5A] dark:bg-[#13233A] dark:text-[#F8FAFC]"
                    >
                      <option value="free">FREE</option>
                      <option value="pro">PRO</option>
                      <option value="elite">ELITE</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#4A4235] dark:text-[#CBD5E1]">
                      Huquq (Rol)
                    </label>
                    <select
                      value={formRole}
                      onChange={(e) =>
                        setFormRole(e.target.value as "user" | "admin")
                      }
                      className="mt-1.5 w-full rounded-xl border border-[#DCD2BC] bg-[#F8F4EA] px-3 py-2.5 font-mono text-sm font-bold text-[#1E1A14] focus:border-[#B45309] dark:focus:border-[#2563EB] focus:outline-none dark:border-[#243B5A] dark:bg-[#13233A] dark:text-[#F8FAFC]"
                    >
                      <option value="user">USER</option>
                      <option value="admin">ADMIN</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#4A4235] dark:text-[#CBD5E1]">
                      Maqsadli Band
                    </label>
                    <select
                      value={formTargetBand}
                      onChange={(e) => setFormTargetBand(Number(e.target.value))}
                      className="mt-1.5 w-full rounded-xl border border-[#DCD2BC] bg-[#F8F4EA] px-3 py-2.5 font-mono text-sm font-bold text-[#1E1A14] focus:border-[#B45309] dark:focus:border-[#2563EB] focus:outline-none dark:border-[#243B5A] dark:bg-[#13233A] dark:text-[#F8FAFC]"
                    >
                      {[6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0].map((b) => (
                        <option key={b} value={b}>
                          Band {b.toFixed(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {modalError && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-medium text-red-700 dark:text-red-300">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{modalError}</span>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalMode(null)}
                    className="rounded-xl border border-[#DCD2BC] px-4 py-2.5 text-xs font-bold text-[#4A4235] hover:bg-[#F3EDE0] dark:border-[#243B5A] dark:text-[#CBD5E1] dark:hover:bg-zinc-900 cursor-pointer"
                  >
                    Bekor qilish
                  </button>
                  <button
                    type="submit"
                    data-testid="admin-modal-save-btn"
                    disabled={modalSaving}
                    className="rounded-xl bg-[#B45309] text-white dark:bg-[#2563EB] dark:text-white px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#92400E] dark:hover:bg-[#3B82F6] disabled:opacity-50 cursor-pointer"
                  >
                    {modalSaving ? "Saqlanmoqda..." : "Saqlash"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
