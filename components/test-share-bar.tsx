"use client";

import { Check, Copy, Send } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

const PRODUCTION_ORIGIN = "https://ielts-nova-omega.vercel.app";

export function buildAbsoluteTestUrl(testUrl: string): string {
  const raw = String(testUrl || "").trim();
  if (/^https?:\/\//i.test(raw)) return raw;
  const origin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : PRODUCTION_ORIGIN;
  if (!raw) {
    return typeof window !== "undefined" && window.location?.href
      ? window.location.href
      : PRODUCTION_ORIGIN;
  }
  return `${origin}${raw.startsWith("/") ? raw : `/${raw}`}`;
}

export function buildTelegramShareUrl(
  absoluteUrl: string,
  title: string,
  bandScore?: number | null
): string {
  const cleanTitle = String(title || "IELTS Nova testi").trim();
  const text =
    bandScore != null && Number.isFinite(bandScore)
      ? `IELTS Nova'da "${cleanTitle}" testini yechdim! Natijam: Band ${bandScore.toFixed(1)} 🎯\nSiz ham ushbu testni yechib ko'ring:`
      : `IELTS Nova'da "${cleanTitle}" testini yechib ko'ring 👇`;
  return `https://t.me/share/url?url=${encodeURIComponent(absoluteUrl)}&text=${encodeURIComponent(text)}`;
}

export async function copyTextSafely(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

interface TestShareBarProps {
  testUrl: string;
  title: string;
  bandScore?: number | null;
  compact?: boolean;
  iconOnly?: boolean;
  className?: string;
}

export function TestShareBar({
  testUrl,
  title,
  bandScore,
  compact = false,
  iconOnly = false,
  className,
}: TestShareBarProps) {
  const [copied, setCopied] = useState(false);

  const absoluteUrl = useMemo(() => buildAbsoluteTestUrl(testUrl), [testUrl]);
  const telegramUrl = useMemo(
    () => buildTelegramShareUrl(absoluteUrl, title, bandScore),
    [absoluteUrl, title, bandScore]
  );

  const handleCopy = useCallback(async () => {
    const ok = await copyTextSafely(absoluteUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  }, [absoluteUrl]);

  if (iconOnly) {
    return (
      <div className={cn("inline-flex items-center gap-1.5", className)}>
        <button
          type="button"
          data-testid="copy-test-link-btn"
          onClick={handleCopy}
          title={copied ? "Link nusxalandi" : "Test linkini nusxalash"}
          aria-label={copied ? "Link nusxalandi" : "Test linkini nusxalash"}
          className={cn(
            "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition",
            copied
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : "border-[var(--lt-border-well)] bg-[var(--lt-well)] text-[var(--lt-text-2)] hover:border-[var(--lt-accent)] hover:text-[var(--lt-text)] dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)] dark:text-[var(--dt-text-2)] dark:hover:border-[var(--dt-accent-hover)] dark:hover:text-[var(--dt-text)]"
          )}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
        <a
          href={telegramUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="share-telegram-btn"
          title="Telegramda jo'natish"
          aria-label="Telegramda jo'natish"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#229ED9]/35 bg-[#229ED9]/10 text-[#0284C7] transition hover:bg-[#229ED9]/20 dark:border-[#38BDF8]/35 dark:bg-[#38BDF8]/12 dark:text-[#38BDF8] dark:hover:bg-[#38BDF8]/22"
        >
          <Send className="h-3.5 w-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2",
        compact ? "" : "rounded-xl border border-[var(--lt-border-well)] bg-[var(--lt-well)]/75 p-2.5 dark:border-[var(--dt-border-well)] dark:bg-[var(--dt-well)]/75",
        className
      )}
    >
      <button
        type="button"
        data-testid="copy-test-link-btn"
        onClick={handleCopy}
        className={cn(
          "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border font-semibold transition",
          compact ? "h-9 px-3 text-xs" : "px-3.5 py-2 text-xs",
          copied
            ? "border-emerald-500/45 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
            : "border-[var(--lt-border-card)] bg-[var(--lt-surface)] text-[var(--lt-text)] hover:border-[var(--lt-accent)] dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-surface)] dark:text-[var(--dt-text)] dark:hover:border-[var(--dt-accent-hover)]"
        )}
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Nusxalandi ✓</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5 opacity-80" />
            <span>Linkni nusxalash</span>
          </>
        )}
      </button>

      <a
        href={telegramUrl}
        target="_blank"
        rel="noopener noreferrer"
        data-testid="share-telegram-btn"
        className={cn(
          "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#229ED9]/40 bg-[#229ED9] font-semibold text-white transition hover:bg-[#1b8ec4]",
          compact ? "h-9 px-3 text-xs" : "px-3.5 py-2 text-xs"
        )}
      >
        <Send className="h-3.5 w-3.5" />
        <span>Telegramda jo&apos;natish</span>
      </a>
    </div>
  );
}
