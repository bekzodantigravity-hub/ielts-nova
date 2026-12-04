export type CustomDesignThemeId =
  | "obsidian-gold"
  | "emerald-atelier"
  | "amethyst-studio"
  | "crimson-carbon"
  | "cyber-cyan"
  | "sunset-copper"
  | "nordic-slate"
  | "rose-velvet"
  | "matrix-lime"
  | "monochrome-noir";

export type DesignThemeId = "default" | CustomDesignThemeId;

export interface ThemePreviewPalette {
  shell: string;
  canvas: string;
  surface: string;
  border: string;
  accent: string;
  accentFg: string;
  text: string;
  glow: string;
}

export interface DesignThemeSpec {
  id: CustomDesignThemeId;
  name: string;
  tagline: string;
  lightTagline: string;
  badge: string;
  preview: ThemePreviewPalette;
  lightPreview: ThemePreviewPalette;
}

export const DESIGN_THEMES: DesignThemeSpec[] = [
  {
    id: "obsidian-gold",
    name: "Obsidian Gold",
    tagline: "Qora oniks va qirollik oltin hashamati",
    lightTagline: "Shampan fil suyagi va qirollik oltin",
    badge: "Luxury",
    preview: {
      shell: "#09090B",
      canvas: "#0E0E11",
      surface: "#151519",
      border: "#2E2A20",
      accent: "#D4A138",
      accentFg: "#0E0C07",
      text: "#FAF7F0",
      glow: "rgba(212, 161, 56, 0.22)",
    },
    lightPreview: {
      shell: "#EAE3D2",
      canvas: "#F3EEE2",
      surface: "#FCF9F2",
      border: "#D6CBB3",
      accent: "#A16207",
      accentFg: "#FFFDF7",
      text: "#1C170E",
      glow: "rgba(212, 161, 56, 0.20)",
    },
  },
  {
    id: "emerald-atelier",
    name: "Emerald Atelier",
    tagline: "Chuqur zumrad o'rmon va sof nefrit",
    lightTagline: "Yumshoq yalpiz-alabaster va zumrad",
    badge: "Botanical",
    preview: {
      shell: "#06110E",
      canvas: "#091814",
      surface: "#0F241E",
      border: "#1E4438",
      accent: "#10B981",
      accentFg: "#031A12",
      text: "#ECFDF5",
      glow: "rgba(16, 185, 129, 0.20)",
    },
    lightPreview: {
      shell: "#DCECE5",
      canvas: "#E8F3EE",
      surface: "#F6FBF8",
      border: "#BDD8CC",
      accent: "#047857",
      accentFg: "#FFFFFF",
      text: "#0B221A",
      glow: "rgba(16, 185, 129, 0.16)",
    },
  },
  {
    id: "amethyst-studio",
    name: "Amethyst Studio",
    tagline: "Binafsha koinot va Linear estetikasi",
    lightTagline: "Mayin lavanda tumani va binafsha",
    badge: "Studio",
    preview: {
      shell: "#0B0914",
      canvas: "#110D1F",
      surface: "#18132B",
      border: "#332957",
      accent: "#8B5CF6",
      accentFg: "#FFFFFF",
      text: "#F5F3FF",
      glow: "rgba(139, 92, 246, 0.24)",
    },
    lightPreview: {
      shell: "#E6E1F5",
      canvas: "#EFEBF9",
      surface: "#FAF8FF",
      border: "#CEC5E8",
      accent: "#6D28D9",
      accentFg: "#FFFFFF",
      text: "#1B1330",
      glow: "rgba(139, 92, 246, 0.18)",
    },
  },
  {
    id: "crimson-carbon",
    name: "Crimson Carbon",
    tagline: "Karbon qora va yoqut alvon aktsent",
    lightTagline: "Chinni pushti-oq va yoqut qizil",
    badge: "Carbon",
    preview: {
      shell: "#0A0809",
      canvas: "#110C0E",
      surface: "#1A1215",
      border: "#3D272E",
      accent: "#E11D48",
      accentFg: "#FFFFFF",
      text: "#FFF1F2",
      glow: "rgba(225, 29, 72, 0.22)",
    },
    lightPreview: {
      shell: "#EFE1E4",
      canvas: "#F7ECEF",
      surface: "#FFF9FA",
      border: "#DEC6CC",
      accent: "#BE123C",
      accentFg: "#FFFFFF",
      text: "#241016",
      glow: "rgba(225, 29, 72, 0.15)",
    },
  },
  {
    id: "cyber-cyan",
    name: "Cyber Cyan",
    tagline: "Arktik neon va futuristik ko'k-yashil",
    lightTagline: "Muzli firuza chizma va arktik tozalik",
    badge: "Futuristic",
    preview: {
      shell: "#050D12",
      canvas: "#08141C",
      surface: "#0E1F2A",
      border: "#1F4459",
      accent: "#06B6D4",
      accentFg: "#03171C",
      text: "#ECFEFF",
      glow: "rgba(6, 182, 212, 0.22)",
    },
    lightPreview: {
      shell: "#DAEAF0",
      canvas: "#E6F2F6",
      surface: "#F5FAFC",
      border: "#B8D6E0",
      accent: "#0E7490",
      accentFg: "#FFFFFF",
      text: "#0A212B",
      glow: "rgba(6, 182, 212, 0.16)",
    },
  },
  {
    id: "sunset-copper",
    name: "Sunset Copper",
    tagline: "Kechki mis va iliq qovurilgan espresso",
    lightTagline: "Iliq o'rik qaymog'i va mis terrakota",
    badge: "Warm",
    preview: {
      shell: "#110B08",
      canvas: "#18100C",
      surface: "#231712",
      border: "#4A3126",
      accent: "#EA580C",
      accentFg: "#FFFFFF",
      text: "#FFF7ED",
      glow: "rgba(234, 88, 12, 0.22)",
    },
    lightPreview: {
      shell: "#EFE0D5",
      canvas: "#F7ECE4",
      surface: "#FFF9F5",
      border: "#DEC6B6",
      accent: "#C2410C",
      accentFg: "#FFFFFF",
      text: "#26140A",
      glow: "rgba(234, 88, 12, 0.16)",
    },
  },
  {
    id: "nordic-slate",
    name: "Nordic Slate",
    tagline: "Skandinaviya muz kulrangi va sokin fokus",
    lightTagline: "Stokgolm bulutli moviy minimalizmi",
    badge: "Minimal",
    preview: {
      shell: "#0E1117",
      canvas: "#141922",
      surface: "#1C2330",
      border: "#344157",
      accent: "#38BDF8",
      accentFg: "#071A26",
      text: "#F0F9FF",
      glow: "rgba(56, 189, 248, 0.20)",
    },
    lightPreview: {
      shell: "#DFE6EE",
      canvas: "#EAEFF5",
      surface: "#F8FAFC",
      border: "#C5D1DF",
      accent: "#0369A1",
      accentFg: "#FFFFFF",
      text: "#0F1B29",
      glow: "rgba(56, 189, 248, 0.15)",
    },
  },
  {
    id: "rose-velvet",
    name: "Rose Velvet",
    tagline: "Baxmal olxo'ri va nafis pushti-oltin",
    lightTagline: "Ipak marvarid va nafis atirgul",
    badge: "Editorial",
    preview: {
      shell: "#120A10",
      canvas: "#1A0E17",
      surface: "#251521",
      border: "#4D2C45",
      accent: "#EC4899",
      accentFg: "#FFFFFF",
      text: "#FDF2F8",
      glow: "rgba(236, 72, 153, 0.22)",
    },
    lightPreview: {
      shell: "#F0DFEA",
      canvas: "#F7EBF3",
      surface: "#FFF8FC",
      border: "#DFC4D6",
      accent: "#BE185D",
      accentFg: "#FFFFFF",
      text: "#26101F",
      glow: "rgba(236, 72, 153, 0.15)",
    },
  },
  {
    id: "matrix-lime",
    name: "Matrix Lime",
    tagline: "Grafit qora va sportiv elektr-laym",
    lightTagline: "Yashil shalfey va botanik laym",
    badge: "Telemetry",
    preview: {
      shell: "#090B09",
      canvas: "#0F120E",
      surface: "#161B15",
      border: "#303D2D",
      accent: "#84CC16",
      accentFg: "#0B1203",
      text: "#F7FEE7",
      glow: "rgba(132, 204, 22, 0.20)",
    },
    lightPreview: {
      shell: "#E2EBD9",
      canvas: "#ECF3E5",
      surface: "#F8FBF5",
      border: "#C4D6B6",
      accent: "#4D7C0F",
      accentFg: "#FFFFFF",
      text: "#14210B",
      glow: "rgba(132, 204, 22, 0.15)",
    },
  },
  {
    id: "monochrome-noir",
    name: "Monochrome Noir",
    tagline: "Shveysariya oq-qora minimalizmi",
    lightTagline: "Shveysariya galereya oq minimalizmi",
    badge: "Swiss",
    preview: {
      shell: "#050505",
      canvas: "#0A0A0A",
      surface: "#141414",
      border: "#2E2E2E",
      accent: "#FAFAFA",
      accentFg: "#09090B",
      text: "#FAFAFA",
      glow: "rgba(255, 255, 255, 0.14)",
    },
    lightPreview: {
      shell: "#E5E5E7",
      canvas: "#F2F2F3",
      surface: "#FFFFFF",
      border: "#D0D0D5",
      accent: "#18181B",
      accentFg: "#FFFFFF",
      text: "#09090B",
      glow: "rgba(24, 24, 27, 0.08)",
    },
  },
];

const VALID_CUSTOM_IDS = new Set<string>(DESIGN_THEMES.map((t) => t.id));

export function isCustomDesignTheme(
  value: unknown
): value is CustomDesignThemeId {
  return typeof value === "string" && VALID_CUSTOM_IDS.has(value);
}

export function normalizeDesignTheme(value: unknown): DesignThemeId {
  return isCustomDesignTheme(value) ? value : "default";
}

export function getDesignThemeSpec(
  id: DesignThemeId
): DesignThemeSpec | null {
  if (id === "default") return null;
  return DESIGN_THEMES.find((t) => t.id === id) ?? null;
}
