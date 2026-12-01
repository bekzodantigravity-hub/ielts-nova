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
    var t = localStorage.getItem("ielts-nova:theme");
    if (!t) {
      var raw = localStorage.getItem("ielts-nova:v2");
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.theme) t = parsed.theme;
      }
    }
    var isDark = t === "dark";
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.style.colorScheme = isDark ? "dark" : "light";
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
      <body className="min-h-screen bg-[#F8F9FB] font-sans text-[#0F172A] antialiased selection:bg-blue-600/15 selection:text-blue-900 dark:bg-[#0B1120] dark:text-[#F8FAFC] dark:selection:bg-blue-500/25 dark:selection:text-blue-100">
        <SplashScreen />
        {children}
      </body>
    </html>
  );
}
