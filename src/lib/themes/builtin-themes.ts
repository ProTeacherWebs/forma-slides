import { ThemeDefinition } from "@/types/presentation";

export const BUILTIN_THEMES: ThemeDefinition[] = [
  {
    id: "swiss-editorial",
    name: "Swiss Editorial",
    description: "Журнальная швейцарская сетка, плотный гротеск и классическая антиква.",
    isBuiltin: true,
    palette: {
      background: "#FAFAF8",
      surface: "#FFFFFF",
      textPrimary: "#141413",
      textSecondary: "#52524D",
      accent: "#1D4ED8",
      accentContrast: "#FFFFFF",
      border: "#DCDCD5",
      chartColors: ["#1D4ED8", "#141413", "#64748B", "#0EA5E9", "#94A3B8"],
    },
    typography: {
      displayFontVar: "var(--font-manrope), sans-serif",
      bodyFontVar: "var(--font-pt-serif), serif",
      monoFontVar: "var(--font-jetbrains-mono), monospace",
      displayFontName: "Manrope",
      bodyFontName: "PT Serif",
      titleTransform: "none",
      titleScale: 1,
    },
    geometry: {
      cardRadius: 4,
      cardBorderWidth: 1,
      accentBarPosition: "top",
      gridStyle: "ruled",
    },
  },
  {
    id: "obsidian-studio",
    name: "Obsidian Studio",
    description: "Угольно-чёрная сцена, чёткие блоки и контрастная техническая типографика.",
    isBuiltin: true,
    palette: {
      background: "#111214",
      surface: "#1B1D21",
      textPrimary: "#F4F4F0",
      textSecondary: "#A3A6AE",
      accent: "#38BDF8",
      accentContrast: "#0B1117",
      border: "#2C3038",
      chartColors: ["#38BDF8", "#818CF8", "#34D399", "#FBBF24", "#94A3B8"],
    },
    typography: {
      displayFontVar: "var(--font-onest), sans-serif",
      bodyFontVar: "var(--font-onest), sans-serif",
      monoFontVar: "var(--font-jetbrains-mono), monospace",
      displayFontName: "Onest",
      bodyFontName: "Onest",
      titleTransform: "none",
      titleScale: 1.02,
    },
    geometry: {
      cardRadius: 10,
      cardBorderWidth: 1,
      accentBarPosition: "left",
      gridStyle: "boxed",
    },
  },
  {
    id: "botanical-monograph",
    name: "Botanical Monograph",
    description: "Минеральная светлая база, выразительная антиква заголовков и шалфейный тон.",
    isBuiltin: true,
    palette: {
      background: "#F3F5F0",
      surface: "#FFFFFF",
      textPrimary: "#1B241E",
      textSecondary: "#4C5B51",
      accent: "#1B4332",
      accentContrast: "#FFFFFF",
      border: "#D5DDD2",
      chartColors: ["#1B4332", "#40916C", "#74C69D", "#52796F", "#95A59A"],
    },
    typography: {
      displayFontVar: "var(--font-cormorant), serif",
      bodyFontVar: "var(--font-golos), sans-serif",
      monoFontVar: "var(--font-jetbrains-mono), monospace",
      displayFontName: "Cormorant Garamond",
      bodyFontName: "Golos Text",
      titleTransform: "none",
      titleScale: 1.12,
    },
    geometry: {
      cardRadius: 12,
      cardBorderWidth: 1,
      accentBarPosition: "none",
      gridStyle: "clean",
    },
  },
  {
    id: "signal-construct",
    name: "Signal Construct",
    description: "Модульный конструктивизм, острые углы и решительный сигнальный акцент.",
    isBuiltin: true,
    palette: {
      background: "#FFFFFF",
      surface: "#F4F4F2",
      textPrimary: "#111111",
      textSecondary: "#4A4A48",
      accent: "#DC2626",
      accentContrast: "#FFFFFF",
      border: "#111111",
      chartColors: ["#DC2626", "#111111", "#737373", "#EF4444", "#A3A3A3"],
    },
    typography: {
      displayFontVar: "var(--font-rubik), sans-serif",
      bodyFontVar: "var(--font-ibm-plex), sans-serif",
      monoFontVar: "var(--font-jetbrains-mono), monospace",
      displayFontName: "Rubik",
      bodyFontName: "IBM Plex Sans",
      titleTransform: "uppercase",
      titleScale: 0.96,
    },
    geometry: {
      cardRadius: 0,
      cardBorderWidth: 2,
      accentBarPosition: "left",
      gridStyle: "boxed",
    },
  },
  {
    id: "nordic-slate",
    name: "Nordic Slate",
    description: "Спокойная скандинавская палитра для аналитических отчётов и таблиц.",
    isBuiltin: true,
    palette: {
      background: "#F1F5F9",
      surface: "#FFFFFF",
      textPrimary: "#0F172A",
      textSecondary: "#475569",
      accent: "#0F766E",
      accentContrast: "#FFFFFF",
      border: "#CBD5E1",
      chartColors: ["#0F766E", "#0284C7", "#334155", "#14B8A6", "#64748B"],
    },
    typography: {
      displayFontVar: "var(--font-golos), sans-serif",
      bodyFontVar: "var(--font-lora), serif",
      monoFontVar: "var(--font-jetbrains-mono), monospace",
      displayFontName: "Golos Text",
      bodyFontName: "Lora",
      titleTransform: "none",
      titleScale: 1,
    },
    geometry: {
      cardRadius: 8,
      cardBorderWidth: 1,
      accentBarPosition: "top",
      gridStyle: "clean",
    },
  },
];

export function resolveTheme(
  themeId: string,
  customThemes: ThemeDefinition[] = []
): ThemeDefinition {
  const found =
    BUILTIN_THEMES.find((t) => t.id === themeId) ||
    customThemes.find((t) => t.id === themeId);
  return found || BUILTIN_THEMES[0];
}
