import {
  ChartElement,
  DiagramElement,
  Slide,
  SlideElement,
  SlideLayoutId,
  TableElement,
  TextElement,
  ThemeDefinition,
} from "@/types/presentation";
import {
  AiOutlineResponse,
  AiOutlineSlide,
  AiSlideContent,
  ALLOWED_LAYOUTS,
  normalizeAiLayoutId,
} from "@/lib/llm/schemas";
import { analyzeElementOverflow } from "@/lib/layout/overflow-engine";
import { formatTypography } from "@/lib/layout/typography";
import { normalizeTheme } from "@/lib/themes/builtin-themes";
import { adjustColorForContrast } from "@/lib/themes/contrast-checker";
import { generateId } from "@/lib/utils";

function makeTextEl({
  role,
  content,
  x,
  y,
  width,
  height,
  fontSize,
  fontWeight,
  color,
  textAlign = "left",
  lineHeight = 1.4,
  listType = "none",
  fontFamily,
  fontStyle = "normal",
}: {
  role: TextElement["role"];
  content: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  fontWeight: 400 | 500 | 600 | 700;
  color: string;
  textAlign?: "left" | "center" | "right";
  lineHeight?: number;
  listType?: "none" | "bullet" | "numbered";
  fontFamily: string;
  fontStyle?: "normal" | "italic";
}): TextElement {
  return {
    id: generateId("el"),
    type: "text",
    role,
    content: formatTypography(content),
    x,
    y,
    width,
    height,
    zIndex: 2,
    style: {
      fontFamily,
      fontSize,
      fontWeight,
      fontStyle,
      textDecoration: "none",
      color,
      textAlign,
      lineHeight,
      listType,
    },
  };
}

function buildVisualElement(
  spec: AiSlideContent,
  theme: ThemeDefinition,
  bounds: { x: number; y: number; width: number; height: number },
  prefer?: "chart" | "table" | "diagram"
): SlideElement | null {
  if (prefer === "table" && spec.table) {
    return {
      id: generateId("el"),
      type: "table",
      ...bounds,
      zIndex: 2,
      headers: spec.table.headers,
      rows: spec.table.rows.map((r) =>
        spec.table!.headers.map((_, idx) => r[idx] ?? "—")
      ),
    } satisfies TableElement;
  }

  if (prefer === "diagram" && spec.diagram) {
    return {
      id: generateId("el"),
      type: "diagram",
      ...bounds,
      zIndex: 2,
      variant: spec.diagram.variant,
      nodes: spec.diagram.nodes.map((n) => ({
        id: generateId("node"),
        title: formatTypography(n.title),
        subtitle: n.subtitle ? formatTypography(n.subtitle) : undefined,
      })),
    } satisfies DiagramElement;
  }

  if (spec.chart) {
    const catCount = spec.chart.categories.length;
    return {
      id: generateId("el"),
      type: "chart",
      ...bounds,
      zIndex: 2,
      chartKind: spec.chart.kind,
      title: formatTypography(spec.chart.title),
      categories: spec.chart.categories,
      series: spec.chart.series.map((s, idx) => ({
        name: s.name,
        values: Array.from({ length: catCount }, (_, cIdx) =>
          Number.isFinite(s.values[cIdx]) ? s.values[cIdx] : 0
        ),
        color: theme.palette.chartColors[idx % theme.palette.chartColors.length],
      })),
      showLegend: true,
      showValues: true,
    } satisfies ChartElement;
  }

  if (spec.table) {
    return {
      id: generateId("el"),
      type: "table",
      ...bounds,
      zIndex: 2,
      headers: spec.table.headers,
      rows: spec.table.rows.map((r) =>
        spec.table!.headers.map((_, idx) => r[idx] ?? "—")
      ),
    } satisfies TableElement;
  }

  if (spec.diagram) {
    return {
      id: generateId("el"),
      type: "diagram",
      ...bounds,
      zIndex: 2,
      variant: spec.diagram.variant,
      nodes: spec.diagram.nodes.map((n) => ({
        id: generateId("node"),
        title: formatTypography(n.title),
        subtitle: n.subtitle ? formatTypography(n.subtitle) : undefined,
      })),
    } satisfies DiagramElement;
  }

  return null;
}

export function buildSlideFromAiSpec(
  spec: AiSlideContent,
  rawTheme: ThemeDefinition
): Slide {
  const theme = normalizeTheme(rawTheme);
  const layoutId: SlideLayoutId = normalizeAiLayoutId(spec.layoutId);
  const padX = theme.geometry.paddingX ?? 80;
  const contentW = 1280 - padX * 2;
  const titleAlign = theme.geometry.titleAlign ?? "left";
  const displayFont = theme.typography.displayFontVar;
  const bodyFont = theme.typography.bodyFontVar;
  const bg = theme.palette.background;
  const tp = adjustColorForContrast(theme.palette.textPrimary, bg, 4.5);
  const ts = adjustColorForContrast(theme.palette.textSecondary, bg, 4.5);
  const ac = adjustColorForContrast(theme.palette.accent, bg, 3.0);
  const titleSizeBase = Math.round(42 * (theme.typography.titleScale || 1));
  const bodySizeBase = Math.round(21 * (theme.typography.bodyScale ?? 1));
  const bodyLh = theme.typography.bodyLineHeight ?? 1.45;

  const bulletsText =
    spec.bullets && spec.bullets.length > 0
      ? spec.bullets.join("\n")
      : spec.bodyBlocks?.[0] || "";
  const isBulletList = Boolean(spec.bullets && spec.bullets.length > 0);
  const elements: SlideElement[] = [];

  switch (layoutId) {
    case "title": {
      const barW = 72;
      const barX =
        titleAlign === "center" ? Math.round((1280 - barW) / 2) : padX;
      elements.push({
        id: generateId("el"),
        type: "shape",
        shapeKind: "rect",
        x: barX,
        y: 175,
        width: barW,
        height: 5,
        zIndex: 1,
        fillColor: theme.palette.accent,
      });
      elements.push(
        makeTextEl({
          role: "title",
          content: spec.title,
          x: padX,
          y: 205,
          width: contentW,
          height: 185,
          fontSize: Math.round(54 * (theme.typography.titleScale || 1)),
          fontWeight: theme.typography.titleWeight ?? 700,
          color: tp,
          textAlign: titleAlign,
          lineHeight: 1.12,
          fontFamily: displayFont,
        })
      );
      if (spec.subtitle || spec.bodyBlocks?.[0]) {
        elements.push(
          makeTextEl({
            role: "subtitle",
            content: spec.subtitle || spec.bodyBlocks?.[0] || "",
            x: titleAlign === "center" ? padX + 80 : padX,
            y: 410,
            width: titleAlign === "center" ? contentW - 160 : contentW - 120,
            height: 110,
            fontSize: Math.round(24 * (theme.typography.bodyScale ?? 1)),
            fontWeight: 400,
            color: ts,
            textAlign: titleAlign,
            lineHeight: bodyLh,
            fontFamily: bodyFont,
          })
        );
      }
      break;
    }

    case "section": {
      elements.push({
        id: generateId("el"),
        type: "shape",
        shapeKind: "rect",
        x: titleAlign === "center" ? 590 : padX,
        y: 235,
        width: 100,
        height: 6,
        zIndex: 1,
        fillColor: theme.palette.accent,
      });
      elements.push(
        makeTextEl({
          role: "title",
          content: spec.title,
          x: padX,
          y: 265,
          width: contentW,
          height: 140,
          fontSize: Math.round(50 * (theme.typography.titleScale || 1)),
          fontWeight: theme.typography.titleWeight ?? 700,
          color: tp,
          textAlign: titleAlign,
          lineHeight: 1.14,
          fontFamily: displayFont,
        })
      );
      if (spec.subtitle || spec.bodyBlocks?.[0]) {
        elements.push(
          makeTextEl({
            role: "subtitle",
            content: spec.subtitle || spec.bodyBlocks?.[0] || "",
            x: padX,
            y: 420,
            width: contentW,
            height: 100,
            fontSize: Math.round(22 * (theme.typography.bodyScale ?? 1)),
            fontWeight: 400,
            color: ts,
            textAlign: titleAlign,
            lineHeight: bodyLh,
            fontFamily: bodyFont,
          })
        );
      }
      break;
    }

    case "quote": {
      const qText = spec.quote?.text || spec.bodyBlocks?.[0] || spec.title;
      const qAuthor = spec.quote?.author || spec.subtitle || "";
      elements.push(
        makeTextEl({
          role: "quote",
          content: `«${qText.replace(/^[«"]|[»"]$/g, "")}»`,
          x: padX + 20,
          y: 195,
          width: contentW - 40,
          height: 240,
          fontSize: Math.round(34 * (theme.typography.titleScale || 1)),
          fontWeight: 600,
          fontStyle: "italic",
          color: tp,
          textAlign: titleAlign,
          lineHeight: 1.32,
          fontFamily: displayFont,
        })
      );
      if (qAuthor) {
        elements.push(
          makeTextEl({
            role: "subtitle",
            content: qAuthor,
            x: padX + 20,
            y: 470,
            width: contentW - 40,
            height: 60,
            fontSize: 20,
            fontWeight: 500,
            color: ac,
            textAlign: titleAlign,
            lineHeight: 1.3,
            fontFamily: bodyFont,
          })
        );
      }
      break;
    }

    case "big_number": {
      elements.push(
        makeTextEl({
          role: "title",
          content: spec.title,
          x: padX,
          y: 64,
          width: contentW,
          height: 76,
          fontSize: titleSizeBase,
          fontWeight: theme.typography.titleWeight ?? 700,
          color: tp,
          lineHeight: 1.15,
          fontFamily: displayFont,
        })
      );
      const stats =
        spec.stats && spec.stats.length > 0
          ? spec.stats.slice(0, 3)
          : [
              { value: "+38%", label: "Рост ключевой метрики" },
              { value: "2.4×", label: "Ускорение процесса" },
              { value: "94%", label: "Удовлетворённость клиентов" },
            ];
      const gap = 28;
      const colW = Math.floor((contentW - gap * (stats.length - 1)) / stats.length);
      stats.forEach((st, idx) => {
        const cx = padX + idx * (colW + gap);
        elements.push({
          id: generateId("el"),
          type: "shape",
          shapeKind: "roundRect",
          x: cx,
          y: 185,
          width: colW,
          height: 360,
          zIndex: 1,
          fillColor: theme.palette.surface,
          strokeColor: theme.palette.border,
          strokeWidth: theme.geometry.cardBorderWidth,
        });
        elements.push(
          makeTextEl({
            role: "stat",
            content: st.value,
            x: cx + 28,
            y: 235,
            width: colW - 56,
            height: 110,
            fontSize: 64,
            fontWeight: 700,
            color: adjustColorForContrast(theme.palette.accent, theme.palette.surface, 3.0),
            lineHeight: 1.05,
            fontFamily: displayFont,
          })
        );
        elements.push(
          makeTextEl({
            role: "body",
            content: st.label,
            x: cx + 28,
            y: 365,
            width: colW - 56,
            height: 140,
            fontSize: bodySizeBase,
            fontWeight: 400,
            color: adjustColorForContrast(theme.palette.textSecondary, theme.palette.surface, 4.5),
            lineHeight: bodyLh,
            fontFamily: bodyFont,
          })
        );
      });
      break;
    }

    case "two_columns":
    case "comparison": {
      elements.push(
        makeTextEl({
          role: "title",
          content: spec.title,
          x: padX,
          y: 64,
          width: contentW,
          height: 76,
          fontSize: titleSizeBase,
          fontWeight: theme.typography.titleWeight ?? 700,
          color: tp,
          lineHeight: 1.15,
          fontFamily: displayFont,
        })
      );
      if (layoutId === "comparison" && spec.table) {
        const tbl = buildVisualElement(
          spec,
          theme,
          { x: padX, y: 170, width: contentW, height: 470 },
          "table"
        );
        if (tbl) elements.push(tbl);
        break;
      }
      const gap = 36;
      const colW = Math.floor((contentW - gap) / 2);
      const col1 =
        spec.bodyBlocks?.[0] ||
        bulletsText ||
        "Ключевые положения первой части анализа.";
      const col2 =
        spec.bodyBlocks?.[1] ||
        (spec.bullets && spec.bullets.length > 2
          ? spec.bullets.slice(Math.ceil(spec.bullets.length / 2)).join("\n")
          : "Сравнительные параметры, риски и выводы.");

      [col1, col2].forEach((txt, idx) => {
        const cx = padX + idx * (colW + gap);
        if (layoutId === "comparison") {
          elements.push({
            id: generateId("el"),
            type: "shape",
            shapeKind: "roundRect",
            x: cx,
            y: 170,
            width: colW,
            height: 460,
            zIndex: 1,
            fillColor: theme.palette.surface,
            strokeColor: idx === 1 ? theme.palette.accent : theme.palette.border,
            strokeWidth: idx === 1 ? 2 : theme.geometry.cardBorderWidth,
          });
        }
        elements.push(
          makeTextEl({
            role: "body",
            content:
              idx === 0 && isBulletList && spec.bullets!.length > 2 && !spec.bodyBlocks?.[0]
                ? spec.bullets!.slice(0, Math.ceil(spec.bullets!.length / 2)).join("\n")
                : txt,
            x: layoutId === "comparison" ? cx + 28 : cx,
            y: layoutId === "comparison" ? 200 : 176,
            width: layoutId === "comparison" ? colW - 56 : colW,
            height: layoutId === "comparison" ? 400 : 450,
            fontSize: bodySizeBase,
            fontWeight: 400,
            color: layoutId === "comparison"
              ? adjustColorForContrast(theme.palette.textPrimary, theme.palette.surface, 4.5)
              : tp,
            lineHeight: bodyLh,
            listType: isBulletList && !spec.bodyBlocks?.[idx] ? "bullet" : "none",
            fontFamily: bodyFont,
          })
        );
      });
      break;
    }

    case "three_columns": {
      elements.push(
        makeTextEl({
          role: "title",
          content: spec.title,
          x: padX,
          y: 64,
          width: contentW,
          height: 76,
          fontSize: titleSizeBase,
          fontWeight: theme.typography.titleWeight ?? 700,
          color: tp,
          lineHeight: 1.15,
          fontFamily: displayFont,
        })
      );
      const rawCols =
        spec.bodyBlocks && spec.bodyBlocks.length >= 3
          ? spec.bodyBlocks.slice(0, 3)
          : spec.bullets && spec.bullets.length >= 3
            ? [
                spec.bullets[0],
                spec.bullets[1],
                spec.bullets.slice(2).join("\n"),
              ]
            : [
                spec.bodyBlocks?.[0] || "Направление 1: ключевые задачи.",
                spec.bodyBlocks?.[1] || "Направление 2: ресурсы и сроки.",
                spec.bodyBlocks?.[2] || "Направление 3: целевые метрики.",
              ];
      const gap = 24;
      const colW = Math.floor((contentW - gap * 2) / 3);
      rawCols.forEach((txt, idx) => {
        const cx = padX + idx * (colW + gap);
        elements.push({
          id: generateId("el"),
          type: "shape",
          shapeKind: "roundRect",
          x: cx,
          y: 175,
          width: colW,
          height: 440,
          zIndex: 1,
          fillColor: theme.palette.surface,
          strokeColor: theme.palette.border,
          strokeWidth: theme.geometry.cardBorderWidth,
        });
        elements.push(
          makeTextEl({
            role: "body",
            content: txt,
            x: cx + 24,
            y: 205,
            width: colW - 48,
            height: 380,
            fontSize: Math.max(16, bodySizeBase - 1),
            fontWeight: 400,
            color: adjustColorForContrast(theme.palette.textPrimary, theme.palette.surface, 4.5),
            lineHeight: bodyLh,
            fontFamily: bodyFont,
          })
        );
      });
      break;
    }

    case "timeline": {
      elements.push(
        makeTextEl({
          role: "title",
          content: spec.title,
          x: padX,
          y: 64,
          width: contentW,
          height: 76,
          fontSize: titleSizeBase,
          fontWeight: theme.typography.titleWeight ?? 700,
          color: tp,
          lineHeight: 1.15,
          fontFamily: displayFont,
        })
      );
      const diagramSpec: AiSlideContent = spec.diagram
        ? spec
        : {
            ...spec,
            diagram: {
              variant: "process_steps",
              nodes: (spec.bullets || spec.bodyBlocks || ["Этап 1", "Этап 2", "Этап 3"])
                .slice(0, 4)
                .map((item, idx) => ({
                  title: `Этап ${idx + 1}`,
                  subtitle: item,
                })),
            },
          };
      const diagramEl = buildVisualElement(
        diagramSpec,
        theme,
        { x: padX, y: 175, width: contentW, height: 450 },
        "diagram"
      );
      if (diagramEl) elements.push(diagramEl);
      break;
    }

    case "chart_focus": {
      elements.push(
        makeTextEl({
          role: "title",
          content: spec.title,
          x: padX,
          y: 60,
          width: contentW,
          height: 72,
          fontSize: titleSizeBase,
          fontWeight: theme.typography.titleWeight ?? 700,
          color: tp,
          lineHeight: 1.15,
          fontFamily: displayFont,
        })
      );
      const visual =
        buildVisualElement(spec, theme, {
          x: padX,
          y: 155,
          width: contentW,
          height: 410,
        }) ||
        ({
          id: generateId("el"),
          type: "chart",
          x: padX,
          y: 155,
          width: contentW,
          height: 410,
          zIndex: 2,
          chartKind: "bar",
          title: spec.title,
          categories: ["Q1", "Q2", "Q3", "Q4"],
          series: [
            {
              name: "Динамика",
              values: [24, 38, 52, 68],
              color: theme.palette.chartColors[0],
            },
          ],
          showLegend: true,
          showValues: true,
        } satisfies ChartElement);
      elements.push(visual);
      if (spec.subtitle || spec.bodyBlocks?.[0]) {
        elements.push(
          makeTextEl({
            role: "caption",
            content: spec.subtitle || spec.bodyBlocks?.[0] || "",
            x: padX,
            y: 585,
            width: contentW,
            height: 64,
            fontSize: 17,
            fontWeight: 400,
            color: ts,
            lineHeight: 1.35,
            fontFamily: bodyFont,
          })
        );
      }
      break;
    }

    case "metrics_and_chart": {
      elements.push(
        makeTextEl({
          role: "title",
          content: spec.title,
          x: padX,
          y: 64,
          width: contentW,
          height: 76,
          fontSize: titleSizeBase,
          fontWeight: theme.typography.titleWeight ?? 700,
          color: tp,
          lineHeight: 1.15,
          fontFamily: displayFont,
        })
      );
      const kpi = spec.stats?.[0] || { value: "+42%", label: "Целевой рост показателя" };
      const leftW = Math.round(contentW * 0.34);
      const rightX = padX + leftW + 28;
      const rightW = contentW - leftW - 28;

      elements.push({
        id: generateId("el"),
        type: "shape",
        shapeKind: "roundRect",
        x: padX,
        y: 172,
        width: leftW,
        height: 460,
        zIndex: 1,
        fillColor: theme.palette.surface,
        strokeColor: theme.palette.border,
        strokeWidth: theme.geometry.cardBorderWidth,
      });
      elements.push(
        makeTextEl({
          role: "stat",
          content: kpi.value,
          x: padX + 24,
          y: 205,
          width: leftW - 48,
          height: 100,
          fontSize: 58,
          fontWeight: 700,
          color: adjustColorForContrast(theme.palette.accent, theme.palette.surface, 3.0),
          lineHeight: 1.05,
          fontFamily: displayFont,
        })
      );
      elements.push(
        makeTextEl({
          role: "body",
          content: `${kpi.label}\n\n${bulletsText}`,
          x: padX + 24,
          y: 325,
          width: leftW - 48,
          height: 280,
          fontSize: Math.max(16, bodySizeBase - 2),
          fontWeight: 400,
          color: adjustColorForContrast(theme.palette.textPrimary, theme.palette.surface, 4.5),
          lineHeight: bodyLh,
          fontFamily: bodyFont,
        })
      );

      const visual =
        buildVisualElement(spec, theme, {
          x: rightX,
          y: 172,
          width: rightW,
          height: 460,
        }) ||
        ({
          id: generateId("el"),
          type: "chart",
          x: rightX,
          y: 172,
          width: rightW,
          height: 460,
          zIndex: 2,
          chartKind: "line",
          title: spec.subtitle || spec.title,
          categories: ["Янв", "Фев", "Мар", "Апр", "Май"],
          series: [
            {
              name: "План",
              values: [20, 28, 36, 48, 62],
              color: theme.palette.chartColors[0],
            },
          ],
          showLegend: true,
          showValues: true,
        } satisfies ChartElement);
      elements.push(visual);
      break;
    }

    case "text_media_left":
    case "text_media_right":
    default: {
      elements.push(
        makeTextEl({
          role: "title",
          content: spec.title,
          x: padX,
          y: 64,
          width: contentW,
          height: 76,
          fontSize: titleSizeBase,
          fontWeight: theme.typography.titleWeight ?? 700,
          color: tp,
          lineHeight: 1.15,
          fontFamily: displayFont,
        })
      );
      const mediaLeft = layoutId === "text_media_left";
      const textW = Math.round(contentW * 0.44);
      const mediaW = contentW - textW - 32;
      const textX = mediaLeft ? padX + mediaW + 32 : padX;
      const mediaX = mediaLeft ? padX : padX + textW + 32;

      elements.push(
        makeTextEl({
          role: "body",
          content:
            bulletsText ||
            spec.subtitle ||
            "Основные тезисы и аналитический комментарий к данным.",
          x: textX,
          y: 175,
          width: textW,
          height: 455,
          fontSize: bodySizeBase,
          fontWeight: 400,
          color: tp,
          lineHeight: bodyLh,
          listType: isBulletList ? "bullet" : "none",
          fontFamily: bodyFont,
        })
      );

      const visual =
        buildVisualElement(spec, theme, {
          x: mediaX,
          y: 175,
          width: mediaW,
          height: 455,
        }) ||
        ({
          id: generateId("el"),
          type: "chart",
          x: mediaX,
          y: 175,
          width: mediaW,
          height: 455,
          zIndex: 2,
          chartKind: "bar",
          title: spec.subtitle || "Ключевые показатели",
          categories: ["Этап 1", "Этап 2", "Этап 3", "Этап 4"],
          series: [
            {
              name: "Значение",
              values: [32, 46, 61, 78],
              color: theme.palette.chartColors[0],
            },
          ],
          showLegend: true,
          showValues: true,
        } satisfies ChartElement);
      elements.push(visual);
      break;
    }
  }

  const draftSlide: Slide = {
    id: generateId("slide"),
    index: Math.max(0, spec.index),
    layoutId,
    notes: spec.notes,
    elements,
  };

  // Прогоняем через контроль переполнения и автоматически адаптируем шрифт
  const checkedElements = draftSlide.elements.map((el) => {
    if (el.type !== "text") return el;
    const report = analyzeElementOverflow(el, draftSlide);
    if (report && report.fitFontSize && report.fitFontSize < el.style.fontSize) {
      return {
        ...el,
        style: {
          ...el.style,
          fontSize: report.fitFontSize,
        },
      };
    }
    return el;
  });

  return {
    ...draftSlide,
    elements: checkedElements,
  };
}

export function buildLocalFallbackOutline(
  topic: string,
  slideCount: number,
  sourceText?: string
): AiOutlineResponse {
  const cleanTopic = topic.trim() || "Презентация проекта";
  const count = Math.max(3, Math.min(30, slideCount));
  const rotation: SlideLayoutId[] = [
    "big_number",
    "text_media_right",
    "two_columns",
    "chart_focus",
    "timeline",
    "comparison",
    "metrics_and_chart",
    "three_columns",
    "quote",
    "text_media_left",
  ];

  const sourceParagraphs = sourceText
    ? sourceText
        .split(/\n{2,}|\r?\n/)
        .map((s) => s.trim())
        .filter((s) => s.length > 10)
    : [];

  const slides: AiOutlineSlide[] = [];
  for (let i = 0; i < count; i++) {
    if (i === 0) {
      slides.push({
        index: 0,
        title: cleanTopic.slice(0, 72),
        layoutId: "title",
        summary: "Титульный слайд и постановка цели",
      });
    } else if (i === count - 1) {
      slides.push({
        index: i,
        title: "Итоги и следующие шаги",
        layoutId: "three_columns",
        summary: "Ключевые выводы и план действий",
      });
    } else {
      const layout = rotation[(i - 1) % rotation.length];
      const snippetTitle = sourceParagraphs[i - 1]
        ? sourceParagraphs[i - 1].slice(0, 56)
        : `Раздел ${i}: ${(ALLOWED_LAYOUTS as readonly string[]).includes(layout) ? getLayoutTopicTitle(layout, cleanTopic) : cleanTopic}`;
      slides.push({
        index: i,
        title: snippetTitle,
        layoutId: layout,
        summary: sourceParagraphs[i - 1] || `Анализ направления ${i}`,
      });
    }
  }

  return {
    deckTitle: cleanTopic.slice(0, 72),
    slides,
  };
}

function getLayoutTopicTitle(layout: SlideLayoutId, topic: string): string {
  switch (layout) {
    case "big_number":
      return "Ключевые показатели эффективности";
    case "chart_focus":
    case "metrics_and_chart":
      return `Динамика и аналитика: ${topic.slice(0, 32)}`;
    case "timeline":
      return "Дорожная карта реализации";
    case "comparison":
      return "Сравнение сценариев";
    case "quote":
      return "Ключевой принцип";
    case "two_columns":
      return "Текущая ситуация и возможности";
    case "three_columns":
      return "Три приоритетных направления";
    default:
      return "Фокус и приоритеты";
  }
}

export function buildLocalFallbackSlide(
  planItem: AiOutlineSlide,
  topic: string,
  totalSlides: number,
  sourceText?: string,
  materialMode: "rework" | "preserve" = "rework"
): AiSlideContent {
  const layoutId = normalizeAiLayoutId(planItem.layoutId);
  const paragraphs = sourceText
    ? sourceText
        .split(/\n{2,}|\r?\n/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];
  const sourceChunk = paragraphs[planItem.index] || paragraphs[planItem.index - 1];

  const baseBody =
    materialMode === "preserve" && sourceChunk
      ? [sourceChunk]
      : [
          planItem.summary ||
            `Детальное раскрытие раздела «${planItem.title}» в рамках темы «${topic.slice(0, 48)}».`,
          "Согласованные параметры оценки и проверяемые ориентиры команды.",
        ];

  return {
    index: planItem.index,
    layoutId,
    title: planItem.title,
    subtitle:
      planItem.index === 0
        ? `${totalSlides} слайдов · Структурированный обзор (${topic.slice(0, 48)})`
        : planItem.summary,
    bodyBlocks: baseBody,
    bullets:
      materialMode === "preserve" && sourceChunk
        ? undefined
        : [
            `Приоритет ${planItem.index + 1}: конкретный измеримый результат`,
            "Снижение операционных издержек и ускорение цикла согласования",
            "Прозрачная отчётность по контрольным точкам квартала",
          ],
    stats:
      layoutId === "big_number" || layoutId === "metrics_and_chart"
        ? [
            { value: "+34%", label: "Целевой прирост ключевой метрики" },
            { value: "2.1×", label: "Рост скорости выполнения задач" },
            { value: "92%", label: "Охват целевого сегмента" },
          ]
        : undefined,
    quote:
      layoutId === "quote"
        ? {
            text:
              sourceChunk ||
              "Чёткая структура и измеримые ориентиры позволяют масштабировать результат без потери качества.",
            author: `Аналитическая записка · ${topic.slice(0, 32)}`,
          }
        : undefined,
    chart:
      layoutId === "chart_focus" ||
      layoutId === "metrics_and_chart" ||
      layoutId === "text_media_right" ||
      layoutId === "text_media_left"
        ? {
            kind: layoutId === "metrics_and_chart" ? "line" : "bar",
            title: "Динамика по кварталам",
            categories: ["Q1", "Q2", "Q3", "Q4"],
            series: [
              { name: "План", values: [24, 38, 52, 68] },
              { name: "Факт", values: [26, 41, 57, 74] },
            ],
          }
        : undefined,
    table:
      layoutId === "comparison"
        ? {
            headers: ["Параметр", "Текущий подход", "Целевой сценарий"],
            rows: [
              ["Время цикла", "14 дней", "4 дня"],
              ["Точность прогноза", "71%", "93%"],
              ["Затраты на поддержку", "100%", "64%"],
            ],
          }
        : undefined,
    diagram:
      layoutId === "timeline"
        ? {
            variant: "process_steps",
            nodes: [
              { title: "Q1 · Подготовка", subtitle: "Аудит базы и цели" },
              { title: "Q2 · Пилот", subtitle: "Запуск и замер метрик" },
              { title: "Q3 · Масштаб", subtitle: "Внедрение на все команды" },
              { title: "Q4 · Контроль", subtitle: "Итоговая оценка эффекта" },
            ],
          }
        : undefined,
  };
}
