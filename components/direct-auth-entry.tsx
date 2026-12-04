"use client";

import { useEffect, useState } from "react";
import { AuthModal } from "@/components/auth-modal";
import { BrandLogo } from "@/components/brand";
import { DesignThemeControls } from "@/components/design-theme-picker";
import { actions, type ClientAuthUser } from "@/lib/store";

export function DirectAuthEntry({
  nextPath = "/dashboard",
  requiredReason = false,
}: {
  nextPath?: string;
  requiredReason?: boolean;
}) {
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { authenticated?: boolean; user?: ClientAuthUser | null }) => {
        if (!active) return;
        if (d.authenticated && d.user && d.user.provider === "google") {
          actions.setAuthUser(d.user);
          window.location.replace(nextPath.startsWith("/") ? nextPath : "/dashboard");
          return;
        }
        actions.clearAuthUser();
        setChecking(false);
      })
      .catch(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [nextPath]);

  return (
    <div className="nova-canvas flex min-h-screen w-full flex-col bg-[var(--lt-shell)] text-[var(--lt-text)] transition-colors duration-200 dark:bg-[var(--dt-shell)] dark:text-[var(--dt-text)]">
      {/* Minimal Clean Header — NO Marketing Ads, NO Promo Banners */}
      <header className="flex h-[56px] shrink-0 items-center justify-between gap-3 border-b border-[var(--lt-border-shell)] bg-[var(--lt-shell)]/90 px-4 backdrop-blur-sm sm:px-6 dark:border-[var(--dt-border-shell)] dark:bg-[var(--dt-shell)]/90">
        <BrandLogo href="/" />
        <DesignThemeControls
          lightLabel="Yorug' rejim"
          darkLabel="Tungi rejim"
        />
      </header>

      {/* Immediate Auto-Start Registration / Sign-In Flow */}
      {checking ? (
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[var(--lt-muted)] dark:text-[var(--dt-muted)]">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
            <span>Kabinet tekshirilmoqda...</span>
          </div>
        </div>
      ) : (
        <AuthModal
          open={true}
          standalone={true}
          onClose={() => {}}
          requiredReason={requiredReason}
          nextPath={nextPath.startsWith("/") ? nextPath : "/dashboard"}
          initialTab="register"
        />
      )}
    </div>
  );
}
