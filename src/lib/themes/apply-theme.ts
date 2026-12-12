import { Slide, SlideElement, TextElement, ThemeDefinition } from "@/types/presentation";
import { analyzeElementOverflow } from "@/lib/layout/overflow-engine";
import { normalizeTheme } from "@/lib/themes/builtin-themes";
import { adjustColorForContrast } from "@/lib/themes/contrast-checker";

export interface ApplyThemeResult {
  slides: Slide[];
  adaptedCount: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function sameHex(a?: string, b?: string): boolean {
  if (!a || !b) return false;
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function applyThemeToSlides(
  slides: Slide[],
  prevThemeRaw: ThemeDefinition,
  nextThemeRaw: ThemeDefinition
): ApplyThemeResult {
  const prevTheme = normalizeTheme(prevThemeRaw);
  const nextTheme = normalizeTheme(nextThemeRaw);

  const titleRatio =
    (nextTheme.typography.titleScale || 1) / (prevTheme.typography.titleScale || 1);
  const bodyRatio =
    (nextTheme.typography.bodyScale ?? 1) / (prevTheme.typography.bodyScale ?? 1);
  const prevPadX = prevTheme.geometry.paddingX ?? 80;
  const nextPadX = nextTheme.geometry.paddingX ?? 80;
  const nextTitleAlign = nextTheme.geometry.titleAlign ?? "left";

  let adaptedCount = 0;

  const updatedSlides: Slide[] = slides.map((slide) => {
    const isHeroLayout =
      slide.layoutId === "title" ||
      slide.layoutId === "section" ||
      slide.layoutId === "quote";

    const resetBg =
      !slide.backgroundColor ||
      sameHex(slide.backgroundColor, prevTheme.palette.background) ||
      sameHex(slide.backgroundColor, prevTheme.palette.surface);
    const nextBackgroundColor = resetBg ? undefined : slide.backgroundColor;
    const effectiveBg = nextBackgroundColor || nextTheme.palette.background;

    const mappedElements: SlideElement[] = slide.elements.map((el) => {
      if (el.type === "text") {
        const isDisplay =
          el.role === "title" || el.role === "stat" || el.role === "quote";
        const nextFontFamily = isDisplay
          ? nextTheme.typography.displayFontVar
          : nextTheme.typography.bodyFontVar;

        let nextFontSize = el.style.fontSize;
        if (el.role === "title") {
          nextFontSize = Math.round(clamp(el.style.fontSize * titleRatio, 24, 88));
        } else if (el.role === "quote") {
          nextFontSize = Math.round(clamp(el.style.fontSize * titleRatio, 18, 48));
        } else if (el.role === "stat") {
          nextFontSize = Math.round(clamp(el.style.fontSize, 36, 96));
        } else {
          nextFontSize = Math.round(clamp(el.style.fontSize * bodyRatio, 13, 38));
        }

        const nextLineHeight =
          el.role === "body" || el.role === "subtitle"
            ? (nextTheme.typography.bodyLineHeight ?? el.style.lineHeight)
            : el.style.lineHeight;

        const targetRoleColor =
          el.role === "stat"
            ? nextTheme.palette.accent
            : el.role === "subtitle" || el.role === "caption"
              ? nextTheme.palette.textSecondary
              : nextTheme.palette.textPrimary;

        const minRatio =
          el.role === "stat" || el.role === "title" ? 3.0 : 4.5;
        const safeColor = adjustColorForContrast(
          targetRoleColor,
          effectiveBg,
          minRatio
        );

        let nextX = el.x;
        let nextW = el.width;
        if (
          Math.abs(el.x - prevPadX) <= 6 &&
          Math.abs(el.width - (1280 - prevPadX * 2)) <= 12
        ) {
          nextX = nextPadX;
          nextW = 1280 - nextPadX * 2;
        }

        const nextAlign =
          isHeroLayout &&
          (el.role === "title" || el.role === "subtitle" || el.role === "quote")
            ? nextTitleAlign
            : el.style.textAlign;

        return {
          ...el,
          x: nextX,
          width: nextW,
          style: {
            ...el.style,
            fontFamily: nextFontFamily,
            fontSize: nextFontSize,
            lineHeight: nextLineHeight,
            color: safeColor,
            textAlign: nextAlign,
          },
        };
      }

      if (el.type === "shape") {
        let nextFill = el.fillColor;
        if (sameHex(el.fillColor, prevTheme.palette.accent)) {
          nextFill = nextTheme.palette.accent;
        } else if (sameHex(el.fillColor, prevTheme.palette.surface)) {
          nextFill = nextTheme.palette.surface;
        } else if (sameHex(el.fillColor, prevTheme.palette.background)) {
          nextFill = nextTheme.palette.background;
        }

        let nextStroke = el.strokeColor;
        if (sameHex(el.strokeColor, prevTheme.palette.border)) {
          nextStroke = nextTheme.palette.border;
        } else if (sameHex(el.strokeColor, prevTheme.palette.accent)) {
          nextStroke = nextTheme.palette.accent;
        }

        let nextX = el.x;
        if (isHeroLayout && el.height <= 10 && el.width <= 160) {
          nextX =
            nextTitleAlign === "center"
              ? Math.round((1280 - el.width) / 2)
              : nextPadX;
        }

        return {
          ...el,
          x: nextX,
          fillColor: nextFill,
          strokeColor: nextStroke,
        };
      }

      if (el.type === "table") {
        if (sameHex(el.headerBgColor, prevTheme.palette.accent)) {
          return {
            ...el,
            headerBgColor: undefined,
            headerTextColor: undefined,
          };
        }
        return el;
      }

      return el;
    });

    const draftSlide: Slide = {
      ...slide,
      backgroundColor: nextBackgroundColor,
      elements: mappedElements,
    };

    let remainingOverflowMsg: string | undefined;
    let remainingSuggestedLayout: Slide["layoutId"] | undefined;

    const checkedElements = mappedElements.map((el) => {
      if (el.type !== "text") return el;
      const report = analyzeElementOverflow(el, draftSlide);
      if (!report) return el;

      if (report.fitFontSize && report.fitFontSize < el.style.fontSize) {
        adaptedCount += 1;
        const fitted: TextElement = {
          ...el,
          style: {
            ...el.style,
            fontSize: report.fitFontSize,
          },
        };
        const afterCheck = analyzeElementOverflow(fitted, draftSlide);
        if (afterCheck) {
          remainingOverflowMsg = `Текст выходит за границы (+${afterCheck.overflowPx}px)`;
          remainingSuggestedLayout = afterCheck.suggestedLayoutId ?? undefined;
        }
        return fitted;
      }

      remainingOverflowMsg = `Текст выходит за границы (+${report.overflowPx}px)`;
      remainingSuggestedLayout = report.suggestedLayoutId ?? undefined;
      return el;
    });

    return {
      ...draftSlide,
      elements: checkedElements,
      overflowWarning: remainingOverflowMsg
        ? {
            message: remainingOverflowMsg,
            suggestedLayoutId: remainingSuggestedLayout,
          }
        : undefined,
    };
  });

  return { slides: updatedSlides, adaptedCount };
}
