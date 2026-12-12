import type { CSSProperties } from "react";
import { ThemeDefinition } from "@/types/presentation";
import { relativeLuminance } from "@/lib/themes/contrast-checker";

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
      bodyScale: 1,
      titleTracking: "-0.025em",
      bodyLineHeight: 1.48,
      titleWeight: 700,
    },
    geometry: {
      cardRadius: 4,
      cardBorderWidth: 1,
      accentBarPosition: "top",
      gridStyle: "ruled",
      paddingX: 80,
      titleAlign: "left",
      cardSurfaceStyle: "flat",
      decorativeMotif: "swiss_rules",
      footerStyle: "editorial_ruled",
      tableHeaderStyle: "underline",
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
      textSecondary: "#B4B8C0",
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
      bodyScale: 1,
      titleTracking: "-0.02em",
      bodyLineHeight: 1.44,
      titleWeight: 700,
    },
    geometry: {
      cardRadius: 10,
      cardBorderWidth: 1,
      accentBarPosition: "left",
      gridStyle: "boxed",
      paddingX: 76,
      titleAlign: "left",
      cardSurfaceStyle: "elevated",
      decorativeMotif: "studio_frame",
      footerStyle: "mono_stamp",
      tableHeaderStyle: "subtle",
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
      textSecondary: "#48574D",
      accent: "#1B4332",
      accentContrast: "#FFFFFF",
      border: "#D5DDD2",
      chartColors: ["#1B4332", "#40916C", "#2D6A4F", "#52796F", "#74C69D"],
    },
    typography: {
      displayFontVar: "var(--font-cormorant), serif",
      bodyFontVar: "var(--font-golos), sans-serif",
      monoFontVar: "var(--font-jetbrains-mono), monospace",
      displayFontName: "Cormorant Garamond",
      bodyFontName: "Golos Text",
      titleTransform: "none",
      titleScale: 1.14,
      bodyScale: 0.98,
      titleTracking: "-0.01em",
      bodyLineHeight: 1.52,
      titleWeight: 700,
    },
    geometry: {
      cardRadius: 12,
      cardBorderWidth: 1,
      accentBarPosition: "none",
      gridStyle: "clean",
      paddingX: 96,
      titleAlign: "center",
      cardSurfaceStyle: "flat",
      decorativeMotif: "editorial_double_rule",
      footerStyle: "minimal_index",
      tableHeaderStyle: "subtle",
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
      chartColors: ["#DC2626", "#111111", "#525252", "#B91C1C", "#737373"],
    },
    typography: {
      displayFontVar: "var(--font-rubik), sans-serif",
      bodyFontVar: "var(--font-ibm-plex), sans-serif",
      monoFontVar: "var(--font-jetbrains-mono), monospace",
      displayFontName: "Rubik",
      bodyFontName: "IBM Plex Sans",
      titleTransform: "uppercase",
      titleScale: 0.94,
      bodyScale: 0.98,
      titleTracking: "0.03em",
      bodyLineHeight: 1.4,
      titleWeight: 700,
    },
    geometry: {
      cardRadius: 0,
      cardBorderWidth: 2,
      accentBarPosition: "left",
      gridStyle: "boxed",
      paddingX: 72,
      titleAlign: "left",
      cardSurfaceStyle: "outlined",
      decorativeMotif: "constructivist_corner",
      footerStyle: "mono_stamp",
      tableHeaderStyle: "accent",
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
      chartColors: ["#0F766E", "#0284C7", "#334155", "#0D9488", "#64748B"],
    },
    typography: {
      displayFontVar: "var(--font-golos), sans-serif",
      bodyFontVar: "var(--font-lora), serif",
      monoFontVar: "var(--font-jetbrains-mono), monospace",
      displayFontName: "Golos Text",
      bodyFontName: "Lora",
      titleTransform: "none",
      titleScale: 1,
      bodyScale: 1,
      titleTracking: "-0.015em",
      bodyLineHeight: 1.48,
      titleWeight: 600,
    },
    geometry: {
      cardRadius: 8,
      cardBorderWidth: 1,
      accentBarPosition: "top",
      gridStyle: "clean",
      paddingX: 80,
      titleAlign: "left",
      cardSurfaceStyle: "elevated",
      decorativeMotif: "nordic_band",
      footerStyle: "minimal_index",
      tableHeaderStyle: "accent",
    },
  },
];

export function normalizeTheme(theme: ThemeDefinition): ThemeDefinition {
  return {
    ...theme,
    typography: {
      ...theme.typography,
      titleTransform: theme.typography.titleTransform ?? "none",
      titleScale: theme.typography.titleScale || 1,
      bodyScale: theme.typography.bodyScale ?? 1,
      titleTracking: theme.typography.titleTracking ?? "-0.02em",
      bodyLineHeight: theme.typography.bodyLineHeight ?? 1.45,
      titleWeight: theme.typography.titleWeight ?? 700,
    },
    geometry: {
      ...theme.geometry,
      paddingX: theme.geometry.paddingX ?? 80,
      titleAlign: theme.geometry.titleAlign ?? "left",
      cardSurfaceStyle: theme.geometry.cardSurfaceStyle ?? "flat",
      decorativeMotif:
        theme.geometry.decorativeMotif ??
        (theme.geometry.gridStyle === "ruled"
          ? "swiss_rules"
          : theme.geometry.gridStyle === "boxed"
            ? "studio_frame"
            : "nordic_band"),
      footerStyle:
        theme.geometry.footerStyle ??
        (theme.geometry.gridStyle === "ruled" ? "editorial_ruled" : "minimal_index"),
      tableHeaderStyle: theme.geometry.tableHeaderStyle ?? "accent",
    },
  };
}

export function resolveTheme(
  themeId: string,
  customThemes: ThemeDefinition[] = []
): ThemeDefinition {
  const found =
    BUILTIN_THEMES.find((t) => t.id === themeId) ||
    customThemes.find((t) => t.id === themeId);
  return normalizeTheme(found || BUILTIN_THEMES[0]);
}

export function getThemeCardStyle(theme: ThemeDefinition): CSSProperties {
  const styleKind = theme.geometry.cardSurfaceStyle ?? "flat";
  const isDarkBg = relativeLuminance(theme.palette.background) < 0.2;

  const base: CSSProperties = {
    backgroundColor: theme.palette.surface,
    borderRadius: theme.geometry.cardRadius,
    border: `${theme.geometry.cardBorderWidth}px solid ${theme.palette.border}`,
  };

  if (styleKind === "elevated") {
    base.boxShadow = isDarkBg
      ? "0 10px 28px rgba(0, 0, 0, 0.42)"
      : "0 8px 24px rgba(15, 23, 42, 0.08)";
  } else if (styleKind === "outlined") {
    base.boxShadow = `4px 4px 0px ${theme.palette.border}`;
  } else if (styleKind === "tinted") {
    base.borderTop = `3px solid ${theme.palette.accent}`;
  }

  return base;
}
