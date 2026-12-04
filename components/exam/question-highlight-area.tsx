"use client";

import { Highlighter, Trash2 } from "lucide-react";
import { type ReactNode, useCallback, useRef, useState } from "react";

export type ExamTheme = "light" | "dark";
export type HighlightColor = "yellow" | "green" | "orange" | "red";

export const HIGHLIGHT_COLORS: Array<{
  id: HighlightColor;
  label: string;
  swatch: string;
  lightBg: string;
  lightFg: string;
  darkBg: string;
  darkFg: string;
}> = [
  {
    id: "yellow",
    label: "Sariq",
    swatch: "#facc15",
    lightBg: "#fde047",
    lightFg: "#111827",
    darkBg: "#eab308",
    darkFg: "#111827",
  },
  {
    id: "green",
    label: "Yashil",
    swatch: "#4ade80",
    lightBg: "#86efac",
    lightFg: "#052e16",
    darkBg: "#22c55e",
    darkFg: "#052e16",
  },
  {
    id: "orange",
    label: "Olovrang",
    swatch: "#fb923c",
    lightBg: "#fdba74",
    lightFg: "#431407",
    darkBg: "#f97316",
    darkFg: "#ffffff",
  },
  {
    id: "red",
    label: "Qizil",
    swatch: "#f87171",
    lightBg: "#fca5a5",
    lightFg: "#450a0a",
    darkBg: "#ef4444",
    darkFg: "#ffffff",
  },
];

export function getHighlightStyle(
  color: HighlightColor | undefined,
  theme: ExamTheme
): { bg: string; fg: string } {
  const entry =
    HIGHLIGHT_COLORS.find((c) => c.id === color) || HIGHLIGHT_COLORS[0];
  return theme === "dark"
    ? { bg: entry.darkBg, fg: entry.darkFg }
    : { bg: entry.lightBg, fg: entry.lightFg };
}

interface QuestionHighlightAreaProps {
  theme: ExamTheme;
  children: ReactNode;
  className?: string;
}

interface FloatingPos {
  x: number;
  y: number;
  range: Range;
}

export function QuestionHighlightArea({
  theme,
  children,
  className = "",
}: QuestionHighlightAreaProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [floating, setFloating] = useState<FloatingPos | null>(null);
  const [activeColor, setActiveColor] = useState<HighlightColor>("yellow");

  const checkSelection = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      setFloating(null);
      return;
    }
    const text = sel.toString();
    if (!text || !text.trim()) {
      setFloating(null);
      return;
    }
    const range = sel.getRangeAt(0);
    const root = rootRef.current;
    if (!root || !root.contains(range.commonAncestorContainer)) {
      setFloating(null);
      return;
    }
    const ancestorEl =
      range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
        ? (range.commonAncestorContainer as HTMLElement)
        : range.commonAncestorContainer.parentElement;
    if (ancestorEl?.closest("input, textarea, select")) {
      setFloating(null);
      return;
    }

    const rect = range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      setFloating(null);
      return;
    }
    setFloating({
      x: Math.max(
        12,
        Math.min(window.innerWidth - 260, rect.left + rect.width / 2 - 120)
      ),
      y: Math.max(12, rect.top - 46),
      range: range.cloneRange(),
    });
  }, []);

  const applyHighlight = (color: HighlightColor = activeColor) => {
    if (!floating) return;
    setActiveColor(color);
    const range = floating.range;
    const { bg, fg } = getHighlightStyle(color, theme);
    try {
      const mark = document.createElement("mark");
      mark.setAttribute("data-cdi-qhl", "1");
      mark.setAttribute("data-hl-color", color);
      mark.style.backgroundColor = bg;
      mark.style.color = fg;
      mark.style.borderRadius = "2px";
      mark.style.padding = "0 2px";
      mark.style.cursor = "pointer";
      mark.title = "Highlightni o'chirish uchun bosing";
      mark.onclick = (ev) => {
        ev.stopPropagation();
        const parent = mark.parentNode;
        if (!parent) return;
        while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
        parent.removeChild(mark);
        parent.normalize();
      };
      const fragment = range.extractContents();
      mark.appendChild(fragment);
      range.insertNode(mark);
    } catch {
      // Ignore partial cross-element range edge cases
    }
    window.getSelection()?.removeAllRanges();
    setFloating(null);
  };

  const clearAllInArea = () => {
    const root = rootRef.current;
    if (!root) return;
    root.querySelectorAll("mark[data-cdi-qhl='1']").forEach((mark) => {
      const parent = mark.parentNode;
      if (!parent) return;
      while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
      parent.removeChild(mark);
      parent.normalize();
    });
    setFloating(null);
  };

  return (
    <div
      ref={rootRef}
      onMouseUp={checkSelection}
      onContextMenu={(e) => {
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed && sel.toString().trim()) {
          e.preventDefault();
          checkSelection();
        }
      }}
      className={`select-text ${className}`}
    >
      {children}

      {floating && (
        <div
          data-testid="question-highlight-toolbar"
          style={{ left: floating.x, top: floating.y }}
          onMouseDown={(e) => e.preventDefault()}
          className={`fixed z-50 flex items-center gap-1 rounded-lg border p-1 shadow-xl ${
            theme === "dark"
              ? "border-[#2c4a75] bg-[#0e203b] text-white"
              : "border-zinc-300 bg-white text-zinc-900"
          }`}
        >
          <div className="flex items-center gap-1 px-1">
            {HIGHLIGHT_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                data-testid={`q-hl-${c.id}`}
                onClick={() => applyHighlight(c.id)}
                title={`${c.label} highlight`}
                aria-label={`${c.label} highlight`}
                className={`h-5 w-5 cursor-pointer rounded-full border transition-transform hover:scale-110 ${
                  activeColor === c.id
                    ? "ring-2 ring-blue-500 ring-offset-1 border-black/30"
                    : "border-black/25"
                }`}
                style={{ backgroundColor: c.swatch }}
              />
            ))}
          </div>

          <div
            className={`h-4 w-px ${theme === "dark" ? "bg-[#2c4a75]" : "bg-zinc-200"}`}
          />

          <button
            type="button"
            data-testid="question-highlight-btn"
            onClick={() => applyHighlight(activeColor)}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold ${
              theme === "dark" ? "hover:bg-[#1a335a]" : "hover:bg-zinc-100"
            }`}
          >
            <Highlighter className="h-3.5 w-3.5" />
            <span>Highlight</span>
          </button>

          <button
            type="button"
            onClick={clearAllInArea}
            title="Barcha belgilarni tozalash"
            className={`cursor-pointer rounded-md p-1.5 ${
              theme === "dark"
                ? "text-slate-400 hover:bg-[#1a335a] hover:text-white"
                : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
            }`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
