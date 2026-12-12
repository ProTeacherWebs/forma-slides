import {
  ThemeCardSurfaceStyle,
  ThemeDecorativeMotif,
  ThemeDefinition,
} from "@/types/presentation";
import { normalizeTheme } from "@/lib/themes/builtin-themes";
import {
  auditAndFixThemeContrast,
  ThemeContrastReport,
} from "@/lib/themes/contrast-checker";
import { generateId } from "@/lib/utils";

export interface FontPairPreset {
  id: string;
  label: string;
  subtitle: string;
  displayFontVar: string;
  bodyFontVar: string;
  displayFontName: string;
  bodyFontName: string;
  defaultTitleScale: number;
  defaultTracking: string;
}

export const FONT_PAIR_PRESETS: FontPairPreset[] = [
  {
    id: "manrope-ptserif",
    label: "Manrope + PT Serif",
    subtitle: "Журнальный контраст гротеска и антиквы",
    displayFontVar: "var(--font-manrope), sans-serif",
    bodyFontVar: "var(--font-pt-serif), serif",
    displayFontName: "Manrope",
    bodyFontName: "PT Serif",
    defaultTitleScale: 1,
    defaultTracking: "-0.025em",
  },
  {
    id: "onest-onest",
    label: "Onest + Onest",
    subtitle: "Современный техно-гротеск",
    displayFontVar: "var(--font-onest), sans-serif",
    bodyFontVar: "var(--font-onest), sans-serif",
    displayFontName: "Onest",
    bodyFontName: "Onest",
    defaultTitleScale: 1.02,
    defaultTracking: "-0.02em",
  },
  {
    id: "cormorant-golos",
    label: "Cormorant + Golos",
    subtitle: "Редакционная классика и читаемый текст",
    displayFontVar: "var(--font-cormorant), serif",
    bodyFontVar: "var(--font-golos), sans-serif",
    displayFontName: "Cormorant Garamond",
    bodyFontName: "Golos Text",
    defaultTitleScale: 1.14,
    defaultTracking: "-0.01em",
  },
  {
    id: "rubik-ibm",
    label: "Rubik + IBM Plex",
    subtitle: "Инженерный и плакатный характер",
    displayFontVar: "var(--font-rubik), sans-serif",
    bodyFontVar: "var(--font-ibm-plex), sans-serif",
    displayFontName: "Rubik",
    bodyFontName: "IBM Plex Sans",
    defaultTitleScale: 0.96,
    defaultTracking: "0.02em",
  },
  {
    id: "golos-lora",
    label: "Golos + Lora",
    subtitle: "Деловой скандинавский баланс",
    displayFontVar: "var(--font-golos), sans-serif",
    bodyFontVar: "var(--font-lora), serif",
    displayFontName: "Golos Text",
    bodyFontName: "Lora",
    defaultTitleScale: 1,
    defaultTracking: "-0.015em",
  },
  {
    id: "manrope-ibm",
    label: "Manrope + IBM Plex",
    subtitle: "Строгие таблицы и финтех-отчёты",
    displayFontVar: "var(--font-manrope), sans-serif",
    bodyFontVar: "var(--font-ibm-plex), sans-serif",
    displayFontName: "Manrope",
    bodyFontName: "IBM Plex Sans",
    defaultTitleScale: 1,
    defaultTracking: "-0.02em",
  },
];

export interface MotifPreset {
  id: ThemeDecorativeMotif;
  label: string;
  desc: string;
}

export const MOTIF_PRESETS: MotifPreset[] = [
  {
    id: "swiss_rules",
    label: "Журнальные линейки",
    desc: "Верхняя полоса и строгая сетка с нижним индексом",
  },
  {
    id: "studio_frame",
    label: "Техническая рамка",
    desc: "Периметр с угловым маркером и штампом слайда",
  },
  {
    id: "editorial_double_rule",
    label: "Книжный кант",
    desc: "Двойная рамка по краям и центрированный номер",
  },
  {
    id: "constructivist_corner",
    label: "Конструктивизм",
    desc: "Жёсткие угловые акценты и нумерация в скобках",
  },
  {
    id: "nordic_band",
    label: "Скандинавская полоса",
    desc: "Спокойная шапка-подложка и минималистичный индекс",
  },
];

export const THEME_PROMPT_SUGGESTIONS = [
  "Тёплая журнальная палитра: кремовая бумага и терракотовый акцент",
  "Ночная студия: глубокий графит, бирюзовый акцент и рамка",
  "Финтех-отчёт в строгом тёмно-синем стиле с чёткими таблицами",
  "Минеральный экостиль: шалфейный зелёный и классическая антиква",
];

export interface ThemeGeneratorOverrides {
  id?: string;
  name?: string;
  fontPairId?: string;
  decorativeMotif?: ThemeDecorativeMotif;
  cardRadius?: number;
  titleTransform?: "none" | "uppercase";
  titleAlign?: "left" | "center";
  paletteOverride?: Partial<ThemeDefinition["palette"]>;
}

export function generateThemeFromPrompt(
  prompt: string,
  overrides?: ThemeGeneratorOverrides
): { theme: ThemeDefinition; report: ThemeContrastReport } {
  const cleanPrompt = prompt.trim();

  const isDark = /тёмн|темн|ноч|графит|угол|dark|night|obsidian|black/i.test(cleanPrompt);
  const isTerracotta = /терракот|тёпл|тепл|крем|песч|оранж|warm|terracotta/i.test(cleanPrompt);
  const isGreen = /зелен|зелён|лес|шалфей|эко|botan|green|sage/i.test(cleanPrompt);
  const isTeal = /бирюз|морск|мед|сканд|nordic|teal|cyan/i.test(cleanPrompt);
  const isRed = /красн|борд|винн|конструкт|алый|signal|red|crimson/i.test(cleanPrompt);
  const isAmber = /золот|янтар|бронз|amber|gold/i.test(cleanPrompt);
  const isEditorial = /журнал|книж|монограф|антикв|люкс|editorial|serif|classic/i.test(cleanPrompt);
  const isConstruct = /конструкт|плакат|брутал|смел|резк|остр|construct|bold/i.test(cleanPrompt);
  const isTech = /техн|студ|it|цифр|saas|стартап|tech|studio/i.test(cleanPrompt);

  let accent = "#1D4ED8";
  if (isTerracotta) accent = "#C2410C";
  else if (isRed) accent = "#B91C1C";
  else if (isGreen) accent = "#15803D";
  else if (isTeal) accent = "#0F766E";
  else if (isAmber) accent = "#B45309";

  const lightBg = isTerracotta
    ? "#FAF6F0"
    : isGreen
      ? "#F2F6F3"
      : isTeal
        ? "#F1F6F6"
        : isAmber
          ? "#FAF7F2"
          : "#F8FAFC";

  const darkBg = isTeal
    ? "#0E1519"
    : isGreen
      ? "#101713"
      : isTerracotta
        ? "#181311"
        : "#121418";

  const darkSurface = isTeal
    ? "#162026"
    : isGreen
      ? "#18221D"
      : isTerracotta
        ? "#221B18"
        : "#1B1E24";

  const defaultPalette: ThemeDefinition["palette"] = isDark
    ? {
        background: darkBg,
        surface: darkSurface,
        textPrimary: "#F4F4F1",
        textSecondary: "#B6BBC4",
        accent: isTerracotta
          ? "#FB923C"
          : isRed
            ? "#F87171"
            : isGreen
              ? "#34D399"
              : isTeal
                ? "#2DD4BF"
                : isAmber
                  ? "#FBBF24"
                  : "#60A5FA",
        accentContrast: "#0F172A",
        border: "#2E3440",
        chartColors: isTerracotta
          ? ["#FB923C", "#FBBF24", "#38BDF8", "#A78BFA", "#94A3B8"]
          : ["#38BDF8", "#34D399", "#FBBF24", "#818CF8", "#94A3B8"],
      }
    : {
        background: lightBg,
        surface: "#FFFFFF",
        textPrimary: "#141413",
        textSecondary: "#4B504C",
        accent,
        accentContrast: "#FFFFFF",
        border: isTerracotta ? "#E5DCCF" : isGreen ? "#D4DFD5" : "#DCE2E8",
        chartColors: [accent, "#1F2937", "#0284C7", "#0F766E", "#64748B"],
      };

  const mergedPalette: ThemeDefinition["palette"] = {
    ...defaultPalette,
    ...overrides?.paletteOverride,
    chartColors: overrides?.paletteOverride?.chartColors ?? defaultPalette.chartColors,
  };

  let autoFontPairId = "manrope-ibm";
  if (isConstruct) autoFontPairId = "rubik-ibm";
  else if (isEditorial && isGreen) autoFontPairId = "cormorant-golos";
  else if (isEditorial) autoFontPairId = "manrope-ptserif";
  else if (isTech || isDark) autoFontPairId = "onest-onest";
  else if (isTeal) autoFontPairId = "golos-lora";

  const fontPair =
    FONT_PAIR_PRESETS.find((f) => f.id === (overrides?.fontPairId || autoFontPairId)) ||
    FONT_PAIR_PRESETS[0];

  let autoMotif: ThemeDecorativeMotif = "nordic_band";
  if (isConstruct) autoMotif = "constructivist_corner";
  else if (isEditorial && (isGreen || isTerracotta)) autoMotif = "editorial_double_rule";
  else if (isEditorial) autoMotif = "swiss_rules";
  else if (isDark || isTech) autoMotif = "studio_frame";

  const decorativeMotif = overrides?.decorativeMotif ?? autoMotif;
  const cardRadius =
    overrides?.cardRadius ??
    (isConstruct ? 0 : isEditorial ? 10 : isDark ? 10 : 6);
  const titleTransform =
    overrides?.titleTransform ?? (isConstruct ? "uppercase" : "none");
  const titleAlign =
    overrides?.titleAlign ??
    (decorativeMotif === "editorial_double_rule" ? "center" : "left");

  const cardSurfaceStyle: ThemeCardSurfaceStyle = isConstruct
    ? "outlined"
    : isDark || isTeal
      ? "elevated"
      : "flat";

  const rawTheme: ThemeDefinition = normalizeTheme({
    id: overrides?.id || generateId("theme"),
    name:
      overrides?.name?.trim() ||
      (cleanPrompt ? cleanPrompt.slice(0, 32) : "Пользовательский стиль"),
    description: cleanPrompt || "Пользовательский стиль оформления",
    isBuiltin: false,
    prompt: cleanPrompt,
    createdAt: Date.now(),
    palette: mergedPalette,
    typography: {
      displayFontVar: fontPair.displayFontVar,
      bodyFontVar: fontPair.bodyFontVar,
      monoFontVar: "var(--font-jetbrains-mono), monospace",
      displayFontName: fontPair.displayFontName,
      bodyFontName: fontPair.bodyFontName,
      titleTransform,
      titleScale: fontPair.defaultTitleScale,
      bodyScale: 1,
      titleTracking: fontPair.defaultTracking,
      bodyLineHeight: 1.46,
      titleWeight: 700,
    },
    geometry: {
      cardRadius,
      cardBorderWidth: isConstruct ? 2 : 1,
      accentBarPosition:
        decorativeMotif === "editorial_double_rule"
          ? "none"
          : decorativeMotif === "studio_frame" || decorativeMotif === "constructivist_corner"
            ? "left"
            : "top",
      gridStyle:
        decorativeMotif === "swiss_rules"
          ? "ruled"
          : decorativeMotif === "studio_frame" || decorativeMotif === "constructivist_corner"
            ? "boxed"
            : "clean",
      paddingX: decorativeMotif === "editorial_double_rule" ? 96 : 80,
      titleAlign,
      cardSurfaceStyle,
      decorativeMotif,
      footerStyle:
        decorativeMotif === "swiss_rules"
          ? "editorial_ruled"
          : decorativeMotif === "studio_frame" || decorativeMotif === "constructivist_corner"
            ? "mono_stamp"
            : "minimal_index",
      tableHeaderStyle: isConstruct || isTeal ? "accent" : "subtle",
    },
  });

  return auditAndFixThemeContrast(rawTheme);
}
