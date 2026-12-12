import { ThemeDefinition } from "@/types/presentation";

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface ThemeContrastReport {
  textPrimaryRatio: number;
  textSecondaryRatio: number;
  accentRatio: number;
  accentContrastRatio: number;
  passesAA: boolean;
  adjustedFields: string[];
}

export function normalizeHex(hex: string): string {
  const cleaned = (hex || "").trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return `#${cleaned[0]}${cleaned[0]}${cleaned[1]}${cleaned[1]}${cleaned[2]}${cleaned[2]}`.toUpperCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned}`.toUpperCase();
  }
  return "#141413";
}

export function hexToRgb(hex: string): RgbColor {
  const norm = normalizeHex(hex).slice(1);
  return {
    r: parseInt(norm.slice(0, 2), 16),
    g: parseInt(norm.slice(2, 4), 16),
    b: parseInt(norm.slice(4, 6), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toByte = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

function linearizeChannel(channel8Bit: number): number {
  const c = channel8Bit / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const rl = linearizeChannel(r);
  const gl = linearizeChannel(g);
  const bl = linearizeChannel(b);
  return 0.2126 * rl + 0.7152 * gl + 0.0722 * bl;
}

export function getContrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function isContrastAA(fg: string, bg: string, isLarge = false): boolean {
  const minRatio = isLarge ? 3.0 : 4.5;
  return getContrastRatio(fg, bg) >= minRatio;
}

export function pickReadableOnColor(bg: string): string {
  const whiteRatio = getContrastRatio("#FFFFFF", bg);
  const darkRatio = getContrastRatio("#0F172A", bg);
  return whiteRatio >= darkRatio ? "#FFFFFF" : "#0F172A";
}

function mixRgb(a: RgbColor, b: RgbColor, t: number): string {
  return rgbToHex(
    a.r + (b.r - a.r) * t,
    a.g + (b.g - a.g) * t,
    a.b + (b.b - a.b) * t
  );
}

function searchTowardsTarget(
  fgRgb: RgbColor,
  targetRgb: RgbColor,
  bg: string,
  minRatio: number
): { hex: string; ratio: number } {
  const extremeHex = rgbToHex(targetRgb.r, targetRgb.g, targetRgb.b);
  const extremeRatio = getContrastRatio(extremeHex, bg);
  if (extremeRatio < minRatio) {
    return { hex: extremeHex, ratio: extremeRatio };
  }

  let lo = 0;
  let hi = 1;
  let bestHex = extremeHex;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    const candidate = mixRgb(fgRgb, targetRgb, mid);
    if (getContrastRatio(candidate, bg) >= minRatio) {
      bestHex = candidate;
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return { hex: bestHex, ratio: getContrastRatio(bestHex, bg) };
}

export function adjustColorForContrast(
  fg: string,
  bg: string,
  minRatio = 4.5
): string {
  const normFg = normalizeHex(fg);
  const normBg = normalizeHex(bg);
  if (getContrastRatio(normFg, normBg) >= minRatio) {
    return normFg;
  }

  const fgRgb = hexToRgb(normFg);
  const darkTarget = hexToRgb("#08090B");
  const lightTarget = hexToRgb("#FAFAF9");
  const bgLum = relativeLuminance(normBg);

  const primaryFirst = bgLum > 0.4 ? darkTarget : lightTarget;
  const fallbackSecond = bgLum > 0.4 ? lightTarget : darkTarget;

  const firstAttempt = searchTowardsTarget(fgRgb, primaryFirst, normBg, minRatio);
  if (firstAttempt.ratio >= minRatio) {
    return firstAttempt.hex;
  }

  const secondAttempt = searchTowardsTarget(fgRgb, fallbackSecond, normBg, minRatio);
  return secondAttempt.ratio > firstAttempt.ratio
    ? secondAttempt.hex
    : firstAttempt.hex;
}

export function auditThemeContrast(theme: ThemeDefinition): ThemeContrastReport {
  const bg = theme.palette.background;
  const surface = theme.palette.surface;
  const textPrimaryRatio = Math.min(
    getContrastRatio(theme.palette.textPrimary, bg),
    getContrastRatio(theme.palette.textPrimary, surface)
  );
  const textSecondaryRatio = Math.min(
    getContrastRatio(theme.palette.textSecondary, bg),
    getContrastRatio(theme.palette.textSecondary, surface)
  );
  const accentRatio = Math.min(
    getContrastRatio(theme.palette.accent, bg),
    getContrastRatio(theme.palette.accent, surface)
  );
  const accentContrastRatio = getContrastRatio(
    theme.palette.accentContrast,
    theme.palette.accent
  );

  const passesAA =
    textPrimaryRatio >= 4.5 &&
    textSecondaryRatio >= 4.5 &&
    accentRatio >= 3.0 &&
    accentContrastRatio >= 4.5;

  return {
    textPrimaryRatio,
    textSecondaryRatio,
    accentRatio,
    accentContrastRatio,
    passesAA,
    adjustedFields: [],
  };
}

function adjustAgainstPair(
  fg: string,
  bg1: string,
  bg2: string,
  minRatio: number
): string {
  let candidate = adjustColorForContrast(fg, bg1, minRatio);
  if (getContrastRatio(candidate, bg2) < minRatio) {
    candidate = adjustColorForContrast(candidate, bg2, minRatio);
  }
  return candidate;
}

export function auditAndFixThemeContrast(theme: ThemeDefinition): {
  theme: ThemeDefinition;
  report: ThemeContrastReport;
} {
  const bg = normalizeHex(theme.palette.background);
  const surface = normalizeHex(theme.palette.surface);
  const adjustedFields: string[] = [];

  const origPrimary = normalizeHex(theme.palette.textPrimary);
  const nextPrimary = adjustAgainstPair(origPrimary, bg, surface, 4.5);
  if (nextPrimary !== origPrimary) {
    adjustedFields.push("Основной текст");
  }

  const origSecondary = normalizeHex(theme.palette.textSecondary);
  const nextSecondary = adjustAgainstPair(origSecondary, bg, surface, 4.5);
  if (nextSecondary !== origSecondary) {
    adjustedFields.push("Вторичный текст");
  }

  const origAccent = normalizeHex(theme.palette.accent);
  const nextAccent = adjustAgainstPair(origAccent, bg, surface, 3.0);
  if (nextAccent !== origAccent) {
    adjustedFields.push("Акцент");
  }

  let nextAccentContrast = normalizeHex(theme.palette.accentContrast);
  if (getContrastRatio(nextAccentContrast, nextAccent) < 4.5) {
    nextAccentContrast = pickReadableOnColor(nextAccent);
    adjustedFields.push("Текст на акценте");
  }

  let chartsAdjusted = false;
  const nextCharts = theme.palette.chartColors.map((c) => {
    const norm = normalizeHex(c);
    const fixed = adjustColorForContrast(norm, surface, 3.0);
    if (fixed !== norm) chartsAdjusted = true;
    return fixed;
  });
  if (chartsAdjusted) {
    adjustedFields.push("Палитра графиков");
  }

  const fixedTheme: ThemeDefinition = {
    ...theme,
    palette: {
      ...theme.palette,
      background: bg,
      surface,
      textPrimary: nextPrimary,
      textSecondary: nextSecondary,
      accent: nextAccent,
      accentContrast: nextAccentContrast,
      border: normalizeHex(theme.palette.border),
      chartColors: nextCharts,
    },
  };

  const baseReport = auditThemeContrast(fixedTheme);
  return {
    theme: fixedTheme,
    report: {
      ...baseReport,
      adjustedFields,
    },
  };
}
