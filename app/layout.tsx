import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { SplashScreen } from "@/components/splash-screen";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "IELTS Nova — Official CDI Mock Suite",
  description:
    "Professional Computer-Delivered IELTS Listening, Reading & Writing Mock Examination Platform.",
  icons: {
    icon: [
      { url: "/icon.png", type: "image/png" },
      { url: "/logo-mark.png", type: "image/png" },
    ],
    shortcut: "/icon.png",
    apple: "/logo-mark.png",
  },
};

const themeInitScript = `
(function() {
  try {
    var dt = localStorage.getItem("ielts-nova:design-theme");
    var t = localStorage.getItem("ielts-nova:theme");
    if (!t || !dt) {
      var raw = localStorage.getItem("ielts-nova:v2");
      if (raw) {
        var parsed = JSON.parse(raw);
        if (!t && parsed && parsed.theme) t = parsed.theme;
        if (!dt && parsed && parsed.designTheme) dt = parsed.designTheme;
      }
    }
    var validCustom = {
      "obsidian-gold": 1,
      "emerald-atelier": 1,
      "amethyst-studio": 1,
      "crimson-carbon": 1,
      "cyber-cyan": 1,
      "sunset-copper": 1,
      "nordic-slate": 1,
      "rose-velvet": 1,
      "matrix-lime": 1,
      "monochrome-noir": 1
    };
    var isCustom = Boolean(dt && validCustom[dt]);
    var isDark = isCustom || t === "dark";
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.style.colorScheme = isDark ? "dark" : "light";
    if (isCustom) {
      document.documentElement.setAttribute("data-design-theme", dt);
    } else {
      document.documentElement.removeAttribute("data-design-theme");
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="uz"
      className={plusJakartaSans.variable}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-[#E6DEC8] font-sans text-[#1E1A14] antialiased selection:bg-[#B45309]/15 dark:bg-[var(--dt-shell)] dark:text-[var(--dt-text)]">
        <SplashScreen />
        {children}
      </body>
    </html>
  );
}
