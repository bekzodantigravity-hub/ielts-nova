"use client";

import { motion } from "framer-motion";
import {
  AlertCircle,
  Camera,
  Check,
  Globe,
  LogOut,
  Moon,
  RotateCcw,
  Save,
  ShieldCheck,
  Sun,
  Trash2,
  User,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { DesignThemeStudioGrid } from "@/components/design-theme-picker";
import { SPRING_SNAPPY, StaggerContainer, StaggerItem } from "@/components/motion";
import { Badge, btnOutline, Card, PageHeader } from "@/components/ui";
import { clearAdminSession } from "@/lib/admin-local-store";
import { DICT, translateGoal } from "@/lib/i18n";
import { actions, useAppState } from "@/lib/store";
import { cn } from "@/lib/utils";

const BAND_CHOICES = [5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0];
const GOAL_CHOICES = [20, 40, 80];

function getCleanInitials(rawName: string): string {
  const cleaned = rawName.replace(/\s*\([^)]*\)\s*/g, " ").trim();
  const words = cleaned
    .split(/\s+/)
    .map((w) => w.replace(/^[^A-Za-z0-9\u0400-\u04FF]+/, ""))
    .filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  if (words.length === 1 && words[0].length > 0) {
    return words[0][0].toUpperCase();
  }
  return "C";
}

export default function SettingsPage() {
  const state = useAppState();
  const t = DICT[state.lang].settings;
  const authT = DICT[state.lang].auth;

  // Local form state for candidate profile
  const [name, setName] = useState(
    state.profile.name && state.profile.name !== "Candidate"
      ? state.profile.name
      : state.authUser?.name || ""
  );
  const [phone, setPhone] = useState(
    state.profile.phone || state.authUser?.phone || ""
  );
  const [birthYear, setBirthYear] = useState<number>(
    state.profile.birthYear ?? state.authUser?.birthYear ?? 2002
  );
  const [goal, setGoal] = useState(
    state.profile.goal || state.authUser?.goal || ""
  );
  const [targetBand, setTargetBand] = useState<number>(
    state.profile.targetBand ?? state.authUser?.targetBand ?? 7.5
  );
  const [examDate, setExamDate] = useState<string>(state.profile.examDate ?? "");
  const [dailyGoal, setDailyGoal] = useState<number>(state.profile.dailyGoal ?? 40);
  const [formHydratedKey, setFormHydratedKey] = useState<string>("");

  const [confirmingReset, setConfirmingReset] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">("idle");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const resolvedAvatar =
    state.profile.avatarDataUrl ||
    (state.authUser?.picture &&
    !state.authUser.picture.includes("dicebear.com") &&
    !state.authUser.picture.includes("backgroundColor=059669")
      ? state.authUser.picture
      : null);

  const handleAvatarFileChange = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setSaveStatus("error");
      setStatusMessage("Faqat rasm fayli (JPG, PNG, WebP) yuklash mumkin.");
      return;
    }
    setAvatarBusy(true);
    setStatusMessage(null);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const size = 240;
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            const minSide = Math.min(img.width, img.height);
            const sx = (img.width - minSide) / 2;
            const sy = (img.height - minSide) / 2;
            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
            const dataUrl = canvas.toDataURL("image/jpeg", 0.86);
            actions.setProfile({ avatarDataUrl: dataUrl });
            setSaveStatus("saved");
            setTimeout(() => setSaveStatus("idle"), 2800);
          }
        } catch {
          setSaveStatus("error");
          setStatusMessage("Rasmni qayta ishlab bo'lmadi.");
        } finally {
          setAvatarBusy(false);
        }
      };
      img.onerror = () => {
        setAvatarBusy(false);
        setSaveStatus("error");
        setStatusMessage("Rasm fayli buzilgan.");
      };
      img.src = String(reader.result || "");
    };
    reader.onerror = () => {
      setAvatarBusy(false);
      setSaveStatus("error");
      setStatusMessage("Rasmni o'qib bo'lmadi.");
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAvatar = () => {
    actions.setProfile({ avatarDataUrl: null });
    setSaveStatus("saved");
    setTimeout(() => setSaveStatus("idle"), 2400);
  };

  // Sync form fields cleanly once real user session/profile hydrates
  useEffect(() => {
    const resolvedEmail = state.authUser?.email || "";
    const resolvedName =
      state.profile.name && state.profile.name !== "Candidate"
        ? state.profile.name
        : state.authUser?.name || "";
    const key = `${resolvedEmail}|${resolvedName}`;
    if (resolvedEmail && key !== formHydratedKey) {
      setName(resolvedName);
      setPhone(state.profile.phone || state.authUser?.phone || "");
      setBirthYear(state.profile.birthYear ?? state.authUser?.birthYear ?? 2002);
      setGoal(state.profile.goal || state.authUser?.goal || "");
      setTargetBand(state.profile.targetBand ?? state.authUser?.targetBand ?? 7.5);
      setExamDate(state.profile.examDate ?? "");
      setDailyGoal(state.profile.dailyGoal ?? 40);
      setFormHydratedKey(key);
    }
  }, [state.authUser, state.profile, formHydratedKey]);

  const currentYear = new Date().getFullYear();
  const calculatedAge = Math.max(12, currentYear - birthYear);

  const savedName = (
    state.profile.name && state.profile.name !== "Candidate"
      ? state.profile.name
      : state.authUser?.name || ""
  ).trim();
  const savedPhone = (state.profile.phone || state.authUser?.phone || "").trim();
  const savedBirthYear = state.profile.birthYear ?? state.authUser?.birthYear ?? 2002;
  const savedGoal = (state.profile.goal || state.authUser?.goal || "").trim();

  const isDirty =
    Boolean(formHydratedKey) &&
    (name.trim() !== savedName ||
      phone.trim() !== savedPhone ||
      birthYear !== savedBirthYear ||
      targetBand !== (state.profile.targetBand ?? state.authUser?.targetBand ?? 7.5) ||
      dailyGoal !== (state.profile.dailyGoal ?? 40) ||
      (examDate || "") !== (state.profile.examDate || "") ||
      goal.trim() !== savedGoal);

  const handleSaveProfile = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setSaveStatus("error");
      setStatusMessage(authT.nameRequiredError || "Ism va familiyangizni kiriting");
      return;
    }

    setIsSaving(true);
    setSaveStatus("idle");
    setStatusMessage(null);

    try {
      const res = await fetch("/api/auth/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          phone: phone.trim(),
          birthYear,
          age: calculatedAge,
          goal: goal.trim() || undefined,
          targetBand,
          examDate: examDate || null,
          dailyGoal,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Profilni saqlashda xatolik yuz berdi");
      }

      // Update both client profile and auth user immediately
      actions.setProfile({
        name: trimmedName,
        phone: phone.trim(),
        birthYear,
        age: calculatedAge,
        goal: goal.trim(),
        targetBand,
        examDate: examDate || null,
        dailyGoal,
      });

      if (data.user) {
        actions.setAuthUser(data.user);
      }

      setSaveStatus("saved");
      setTimeout(() => {
        setSaveStatus("idle");
      }, 3500);
    } catch (err) {
      setSaveStatus("error");
      setStatusMessage(err instanceof Error ? err.message : "Xatolik yuz berdi");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    clearAdminSession();
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      /* ignore */
    }
    actions.clearAuthUser();
    window.location.href = "/";
  };

  return (
    <StaggerContainer className="space-y-6">
      <PageHeader
        title={t.title}
        subtitle={t.subtitle}
        actions={
          <div className="flex items-center gap-2.5">
            {saveStatus === "saved" ? (
              <Badge tone="emerald" mono>
                <Check className="h-3 w-3" />
                {t.saveSuccessToast}
              </Badge>
            ) : isDirty ? (
              <Badge tone="sky" mono>
                <AlertCircle className="h-3 w-3" />
                {t.unsavedChanges}
              </Badge>
            ) : null}

            <button
              type="button"
              data-testid="header-save-profile-btn"
              disabled={isSaving}
              onClick={() => void handleSaveProfile()}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer",
                isDirty
                  ? "bg-[var(--lt-accent)] text-white shadow-sm shadow-blue-900/15 hover:bg-[var(--lt-accent-hover)] dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] dark:hover:bg-[var(--dt-accent-hover)]"
                  : "border border-[var(--lt-border-card)] bg-[var(--lt-surface)] text-[var(--lt-text-2)] shadow-xs hover:bg-[var(--lt-well)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text-2)] dark:hover:bg-[var(--dt-elevated)]"
              )}
            >
              {isSaving ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>{t.savingBtn}</span>
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  <span>{t.saveChangesBtn}</span>
                </>
              )}
            </button>
          </div>
        }
      />

      {/* Verified Account & Profile Avatar Upload Card */}
      {state.authUser && (
        <StaggerItem>
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="relative shrink-0">
                  <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border border-[var(--lt-border-card)] bg-[var(--lt-canvas)] ring-2 ring-white dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-surface)] dark:ring-white/[0.06]">
                    {resolvedAvatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resolvedAvatar}
                        alt={state.authUser.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-center"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center bg-[var(--lt-accent)] text-lg font-semibold text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)]">
                        {getCleanInitials(state.authUser.name)}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    data-testid="avatar-upload-trigger"
                    disabled={avatarBusy}
                    onClick={() => avatarInputRef.current?.click()}
                    title="Profil rasmini yuklash"
                    className="absolute -right-0.5 -bottom-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[var(--lt-accent)] text-white shadow-sm transition-colors hover:bg-[var(--lt-accent-hover)] dark:border-[var(--dt-surface)] dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] dark:hover:bg-[var(--dt-accent-hover)] cursor-pointer"
                  >
                    <Camera className="h-3.5 w-3.5" />
                  </button>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => {
                      handleAvatarFileChange(e.target.files?.[0] || null);
                      e.target.value = "";
                    }}
                  />
                </div>

                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--lt-accent-soft-text)] dark:text-[var(--dt-accent-text)]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>{t.accountSection}</span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-base font-semibold text-[var(--lt-text)] dark:text-white">
                    <span>{state.authUser.name}</span>
                    <Badge tone="blue">
                      {(state.authUser.plan || state.profile.plan || "free").toUpperCase()}
                    </Badge>
                  </div>
                  <div className="text-xs text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                    {state.authUser.email}
                    {(state.authUser.phone || state.profile.phone) &&
                      ` · ${state.authUser.phone || state.profile.phone}`}
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={avatarBusy}
                      onClick={() => avatarInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--lt-border-card)] bg-[var(--lt-surface)] px-2.5 py-1 text-xs font-medium text-[var(--lt-text-2)] shadow-xs transition-colors hover:bg-[var(--lt-well)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-elevated)] dark:text-[var(--dt-text-2)] dark:hover:bg-[var(--dt-elevated)] cursor-pointer"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      <span>
                        {avatarBusy
                          ? "Yuklanmoqda..."
                          : state.profile.avatarDataUrl
                            ? "Rasmni almashtirish"
                            : "Rasm yuklash"}
                      </span>
                    </button>
                    {state.profile.avatarDataUrl && (
                      <button
                        type="button"
                        onClick={handleRemoveAvatar}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--lt-muted)] transition-colors hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>O&apos;chirish</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleSignOut()}
                className={btnOutline}
              >
                <LogOut className="h-4 w-4 text-rose-500" />
                <span>{t.signOutBtn}</span>
              </button>
            </div>
          </Card>
        </StaggerItem>
      )}

      {/* Candidate Profile Card */}
      <StaggerItem>
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-[var(--lt-border-card)] pb-4 dark:border-[var(--dt-border-card)]">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--lt-accent-tint)] text-[var(--lt-accent-text)] dark:bg-[var(--dt-accent-tint)] dark:text-[var(--dt-accent-text)]">
                <User className="h-4 w-4" />
              </span>
              <h2 className="text-base font-bold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                {t.profileSection}
              </h2>
            </div>
            {isDirty && (
              <span className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 tabular-nums text-[11px] font-semibold text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/50 dark:text-sky-300">
                <AlertCircle className="h-3 w-3" />
                {t.unsavedChanges}
              </span>
            )}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {/* Candidate Name Input */}
            <div className="sm:col-span-2">
              <label
                htmlFor="candidateName"
                className="block text-xs font-semibold text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]"
              >
                {t.nameLabel} <span className="text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">*</span>
              </label>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                <input
                  id="candidateName"
                  data-testid="settings-candidate-name"
                  type="text"
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jasur Karimov"
                  className="w-full max-w-md rounded-xl border border-[var(--lt-border-well)] bg-[var(--lt-well)] px-3.5 py-2.5 text-sm font-semibold text-[var(--lt-text)] outline-none transition-all focus:border-[var(--lt-accent)] dark:focus:border-[var(--dt-accent)] focus:ring-2 focus:ring-[var(--lt-accent-ring)] dark:focus:ring-[var(--dt-accent-ring)] dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-text)]"
                />
                <button
                  type="button"
                  data-testid="inline-save-profile-btn"
                  disabled={isSaving}
                  onClick={() => void handleSaveProfile()}
                  className="btn-sheen inline-flex items-center gap-2 rounded-xl bg-[var(--lt-accent)] px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-blue-900/15 hover:bg-[var(--lt-accent-hover)] transition-colors cursor-pointer dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] dark:hover:bg-[var(--dt-accent-hover)]"
                >
                  {isSaving ? (
                    <>
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span>{t.savingBtn}</span>
                    </>
                  ) : saveStatus === "saved" ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>{t.saveSuccessToast}</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-3.5 w-3.5" />
                      <span>{t.saveChangesBtn}</span>
                    </>
                  )}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                {t.nameHint}
              </p>
            </div>

            {/* Candidate Phone Number */}
            <div className="sm:col-span-2">
              <label
                htmlFor="candidatePhone"
                className="block text-xs font-semibold text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]"
              >
                Telefon raqam
              </label>
              <input
                id="candidatePhone"
                data-testid="settings-candidate-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+998 90 123 45 67"
                className="mt-1.5 w-full max-w-md rounded-xl border border-[var(--lt-border-well)] bg-[var(--lt-well)] px-3.5 py-2.5 tabular-nums text-sm font-semibold text-[var(--lt-text)] outline-none transition-all focus:border-[var(--lt-accent)] dark:focus:border-[var(--dt-accent)] focus:ring-2 focus:ring-[var(--lt-accent-ring)] dark:focus:ring-[var(--dt-accent-ring)] dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-text)]"
              />
            </div>

            {/* Candidate Birth Year & Calculated Age */}
            <div>
              <label
                htmlFor="candidateBirthYear"
                className="block text-xs font-semibold text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]"
              >
                {authT.birthYearLabel}
              </label>
              <div className="mt-1.5 flex items-center gap-2.5">
                <input
                  id="candidateBirthYear"
                  type="number"
                  min={1970}
                  max={new Date().getFullYear() - 10}
                  value={birthYear}
                  onChange={(e) => setBirthYear(Number(e.target.value))}
                  className="w-32 rounded-xl border border-[var(--lt-border-well)] bg-[var(--lt-well)] px-3.5 py-2.5 tabular-nums text-sm font-bold text-[var(--lt-text)] outline-none transition-all focus:border-[var(--lt-accent)] dark:focus:border-[var(--dt-accent)] focus:ring-2 focus:ring-[var(--lt-accent-ring)] dark:focus:ring-[var(--dt-accent-ring)] dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-text)]"
                />
                <span className="tabular-nums text-xs font-bold text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]">
                  {calculatedAge} {authT.yearsOld}
                </span>
              </div>
            </div>

            {/* Candidate Main Goal */}
            <div>
              <label
                htmlFor="candidateGoal"
                className="block text-xs font-semibold text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]"
              >
                {authT.goalLabel}
              </label>
              <input
                id="candidateGoal"
                type="text"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="Chet elda ta'lim (Bakalavr / Magistratura)"
                className="mt-1.5 w-full rounded-xl border border-[var(--lt-border-well)] bg-[var(--lt-well)] px-3.5 py-2.5 text-sm font-medium text-[var(--lt-text)] outline-none transition-all focus:border-[var(--lt-accent)] dark:focus:border-[var(--dt-accent)] focus:ring-2 focus:ring-[var(--lt-accent-ring)] dark:focus:ring-[var(--dt-accent-ring)] dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-text)]"
              />
            </div>

            {/* IELTS Target Band Selection */}
            <div>
              <label className="block text-xs font-semibold text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
                {t.targetLabel}
              </label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {BAND_CHOICES.map((b) => {
                  const active = targetBand === b;
                  return (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setTargetBand(b)}
                      className={cn(
                        "relative rounded-lg px-3 py-1.5 tabular-nums text-xs font-bold transition-colors cursor-pointer",
                        active
                          ? "text-white dark:text-[var(--dt-accent-fg)]"
                          : "border border-[var(--lt-border-card)] bg-[var(--lt-surface)] text-[var(--lt-text-2)] hover:border-zinc-400 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text-2)]"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="settings-band-pill"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 rounded-lg bg-[var(--lt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] shadow-xs shadow-zinc-950/5"
                        />
                      )}
                      <span className="relative z-10">{b.toFixed(1)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Planned Exam Date */}
            <div>
              <label
                htmlFor="examDateField"
                className="block text-xs font-semibold text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]"
              >
                {t.examDateLabel}
              </label>
              <input
                id="examDateField"
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="mt-2 rounded-xl border border-[var(--lt-border-well)] bg-[var(--lt-well)] px-3.5 py-2 tabular-nums text-xs text-[var(--lt-text)] outline-none transition-all focus:border-[var(--lt-accent)] dark:focus:border-[var(--dt-accent)] focus:ring-2 focus:ring-[var(--lt-accent-ring)] dark:focus:ring-[var(--dt-accent-ring)] dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-text)]"
              />
            </div>

            {/* Daily Questions Goal */}
            <div>
              <label className="block text-xs font-semibold text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
                {t.dailyGoalLabel}
              </label>
              <div className="mt-2 flex gap-2">
                {GOAL_CHOICES.map((g) => {
                  const active = dailyGoal === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setDailyGoal(g)}
                      className={cn(
                        "relative rounded-lg px-3.5 py-1.5 tabular-nums text-xs font-bold transition-colors cursor-pointer",
                        active
                          ? "text-white dark:text-[var(--dt-accent-fg)]"
                          : "border border-[var(--lt-border-card)] bg-[var(--lt-surface)] text-[var(--lt-text-2)] hover:border-zinc-400 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text-2)]"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="settings-goal-pill"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 rounded-lg bg-[var(--lt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] shadow-2xs shadow-zinc-950/5"
                        />
                      )}
                      <span className="relative z-10">{g}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Explicit Save Action Banner & Button */}
          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--lt-border-card)] bg-[var(--lt-well)] p-4 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)]">
            <div>
              <div className="text-sm font-bold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                {isDirty ? t.unsavedChanges : t.allSaved}
              </div>
              <p className="text-xs text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                {statusMessage
                  ? statusMessage
                  : isDirty
                    ? "Kiritilgan barcha o'zgarishlar platforma va server bazasida saqlanadi."
                    : "Profil ma'lumotlari hozirgi sessiyada to'liq yangilangan."}
              </p>
            </div>

            <button
              type="button"
              data-testid="main-save-profile-btn"
              disabled={isSaving}
              onClick={() => void handleSaveProfile()}
              className={cn(
                "btn-sheen inline-flex items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold shadow-sm transition-colors cursor-pointer",
                isDirty
                  ? "bg-[var(--lt-accent)] text-white shadow-blue-900/15 hover:bg-[var(--lt-accent-hover)] dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] dark:hover:bg-[var(--dt-accent-hover)]"
                  : "border border-[var(--lt-border-card)] bg-[var(--lt-surface)] text-[var(--lt-text-2)] hover:bg-[var(--lt-well)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-elevated)] dark:text-[var(--dt-text-2)] dark:hover:bg-[var(--dt-elevated)]"
              )}
            >
              {isSaving ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>{t.savingBtn}</span>
                </>
              ) : saveStatus === "saved" ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>{t.saveSuccessToast}</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>{t.saveChangesBtn}</span>
                </>
              )}
            </button>
          </div>
        </Card>
      </StaggerItem>

      {/* Appearance & 3-Language Switcher */}
      <StaggerItem>
        <Card className="p-5 sm:p-6">
          <div className="flex items-center gap-2.5 border-b border-[var(--lt-border-card)] pb-4 dark:border-[var(--dt-border-card)]">
            <Globe className="h-4 w-4 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]" />
            <h2 className="text-base font-bold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
              {t.appearanceSection}
            </h2>
          </div>

          <div className="mt-5 space-y-6">
            <div>
              <div className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
                <span>{t.themeLabel}</span>
                {state.designTheme !== "default" && (
                  <span className="text-[11px] font-medium text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
                    Faol dizaynning Light / Dark ko&apos;rinishini tanlang
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => actions.setTheme("light")}
                  className={cn(
                    "flex items-center justify-between rounded-xl border p-4 text-left transition-all cursor-pointer",
                    state.theme === "light"
                      ? "border-[var(--lt-accent-border)] bg-[var(--lt-canvas)] dark:border-[var(--dt-accent-border)] dark:bg-[var(--dt-accent-tint-sm)]"
                      : "border-[var(--lt-border-card)] bg-[var(--lt-surface)] hover:border-slate-300 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-canvas)]"
                  )}
                >
                  <span className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-500/20 dark:bg-amber-500/15 dark:text-amber-400">
                      <Sun className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                      {t.light}
                    </span>
                  </span>
                  {state.theme === "light" && (
                    <Check className="h-4 w-4 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => actions.setTheme("dark")}
                  className={cn(
                    "flex items-center justify-between rounded-xl border p-4 text-left transition-all cursor-pointer",
                    state.theme === "dark"
                      ? "border-[var(--lt-accent-border)] bg-[var(--lt-canvas)] dark:border-[var(--dt-accent-border)] dark:bg-[var(--dt-accent-tint-sm)]"
                      : "border-[var(--lt-border-card)] bg-[var(--lt-surface)] hover:border-slate-300 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-canvas)]"
                  )}
                >
                  <span className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/25 dark:bg-[var(--dt-shell)] dark:text-[var(--dt-accent-text)]">
                      <Moon className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-semibold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
                      {t.dark}
                    </span>
                  </span>
                  {state.theme === "dark" && (
                    <Check className="h-4 w-4 text-[var(--lt-accent-text)] dark:text-[var(--dt-accent-text)]" />
                  )}
                </button>
              </div>
            </div>

            <div className="border-t border-[var(--lt-border-card)] pt-5 dark:border-[var(--dt-border-card)]">
              <DesignThemeStudioGrid />
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold text-[var(--lt-text-2)] dark:text-[var(--dt-text-2)]">
                {t.langLabel || "Tizim tili"}
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[var(--lt-border-card)] bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)] p-4 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-well)]">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--lt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] tabular-nums text-xs font-bold text-white shadow-xs">
                    UZ
                  </span>
                  <div>
                    <div className="tabular-nums text-xs font-bold text-[var(--lt-text)] dark:text-[var(--dt-text-2)]">
                      O&apos;zbek tili (Lotin yozuvi)
                    </div>
                    <div className="text-xs text-[var(--lt-text-2)] dark:text-[var(--dt-muted)]">
                      Rasmiy Cambridge CDI standartiga to&apos;liq moslashtirilgan interfeys
                    </div>
                  </div>
                </div>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--lt-accent)] text-white dark:bg-[var(--dt-accent)] dark:text-[var(--dt-accent-fg)] text-white">
                  <Check className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          </div>
        </Card>
      </StaggerItem>

      {/* Danger / Reset Local Data */}
      <StaggerItem>
        <Card className="p-5 sm:p-6">
          <h2 className="text-base font-bold text-[var(--lt-text)] dark:text-[var(--dt-text)]">
            {t.dangerSection}
          </h2>
          <p className="mt-1 text-xs text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
            {t.dangerDesc}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            {!confirmingReset ? (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className={btnOutline}
              >
                <RotateCcw className="h-4 w-4 text-red-600 dark:text-red-400" />
                <span>{t.resetBtn}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    actions.reset();
                    setConfirmingReset(false);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 cursor-pointer"
                >
                  <span>{t.confirmReset}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className={btnOutline}
                >
                  <span>{t.cancel}</span>
                </button>
              </>
            )}
          </div>
        </Card>
      </StaggerItem>
    </StaggerContainer>
  );
}
