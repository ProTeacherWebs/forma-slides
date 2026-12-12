import {
  DiagramElement,
  Slide,
  SlideElement,
  SlideLayoutId,
  TextElement,
  ThemeDefinition,
} from "@/types/presentation";
import { generateId } from "@/lib/utils";

export interface LayoutPresetMeta {
  id: SlideLayoutId;
  name: string;
  description: string;
}

export const LAYOUT_CATALOG: LayoutPresetMeta[] = [
  { id: "title", name: "Титульный", description: "Заголовок и подзаголовок по центру композиции" },
  { id: "section", name: "Разделитель", description: "Крупная смена главы или темы" },
  { id: "text_media_right", name: "Текст + График", description: "Тезисы слева, визуальный блок справа" },
  { id: "text_media_left", name: "График + Текст", description: "Визуал слева, пояснение справа" },
  { id: "two_columns", name: "Две колонки", description: "Сбалансированное деление на два блока" },
  { id: "three_columns", name: "Три колонки", description: "Три равнозначных направления или тезиса" },
  { id: "big_number", name: "Крупные цифры", description: "Ключевые KPI-метрики с подписями" },
  { id: "comparison", name: "Сравнение", description: "Сопоставление «До / После» или «А vs Б»" },
  { id: "quote", name: "Цитата", description: "Акцентное высказывание и автор" },
  { id: "timeline", name: "Таймлайн", description: "Дорожная карта и этапы развития" },
  { id: "chart_focus", name: "Аналитика", description: "Крупный график или таблица с выводом" },
  { id: "metrics_and_chart", name: "KPI + График", description: "Ключевой показатель слева и диаграмма справа" },
];

export function reflowSlideToLayout(
  slide: Slide,
  targetLayout: SlideLayoutId,
  theme: ThemeDefinition
): Slide {
  const texts = slide.elements.filter((el): el is TextElement => el.type === "text");
  const titleText =
    texts.find((t) => t.role === "title")?.content ||
    texts[0]?.content ||
    "Заголовок слайда";
  const statTexts = texts.filter((t) => t.role === "stat");
  const bodyTexts = texts.filter((t) => t.role !== "title" && t.role !== "stat");
  const primaryBody =
    bodyTexts[0]?.content || "Ключевые тезисы и аргументы по теме слайда.";
  const secondaryBody =
    bodyTexts[1]?.content || "Дополнительный контекст и ожидаемый результат.";
  const tertiaryBody =
    bodyTexts[2]?.content || "Итоговый эффект и метрики контроля.";

  const visualEl = slide.elements.find(
    (el) =>
      el.type === "chart" ||
      el.type === "table" ||
      el.type === "diagram" ||
      el.type === "image"
  );
  const existingDiagram = slide.elements.find(
    (el): el is DiagramElement => el.type === "diagram"
  );

  const displayFont = theme.typography.displayFontVar;
  const bodyFont = theme.typography.bodyFontVar;
  const tp = theme.palette.textPrimary;
  const ts = theme.palette.textSecondary;
  const ac = theme.palette.accent;

  const baseTitle = (
    x: number,
    y: number,
    w: number,
    h: number,
    size = 44,
    align: "left" | "center" = "left"
  ): SlideElement => ({
    id: generateId("el"),
    type: "text",
    role: "title",
    content: titleText,
    x,
    y,
    width: w,
    height: h,
    zIndex: 2,
    style: {
      fontFamily: displayFont,
      fontSize: size,
      fontWeight: 700,
      fontStyle: "normal",
      textDecoration: "none",
      color: tp,
      textAlign: align,
      lineHeight: 1.15,
    },
  });

  const baseBody = (
    content: string,
    x: number,
    y: number,
    w: number,
    h: number,
    size = 22,
    color = ts,
    align: "left" | "center" = "left",
    role: "body" | "subtitle" | "stat" | "quote" = "body"
  ): SlideElement => ({
    id: generateId("el"),
    type: "text",
    role,
    content,
    x,
    y,
    width: w,
    height: h,
    zIndex: 2,
    style: {
      fontFamily: role === "stat" ? displayFont : bodyFont,
      fontSize: size,
      fontWeight: role === "stat" ? 700 : 400,
      fontStyle: role === "quote" ? "italic" : "normal",
      textDecoration: "none",
      color,
      textAlign: align,
      lineHeight: 1.45,
    },
  });

  let elements: SlideElement[] = [];

  switch (targetLayout) {
    case "title":
      elements = [
        baseTitle(110, 210, 1060, 140, 62, "center"),
        baseBody(primaryBody, 220, 375, 840, 110, 24, ts, "center", "subtitle"),
      ];
      break;
    case "section":
      elements = [
        {
          id: generateId("el"),
          type: "shape",
          shapeKind: "rect",
          x: 96,
          y: 250,
          width: 72,
          height: 6,
          zIndex: 1,
          fillColor: ac,
        },
        baseTitle(96, 280, 1088, 120, 56, "left"),
        baseBody(primaryBody, 96, 415, 780, 90, 22, ts, "left", "subtitle"),
      ];
      break;
    case "two_columns":
      elements = [
        baseTitle(80, 64, 1120, 76, 42),
        baseBody(primaryBody, 80, 176, 536, 460, 22, tp),
        baseBody(secondaryBody, 664, 176, 536, 460, 22, tp),
      ];
      break;
    case "three_columns":
      elements = [
        baseTitle(80, 64, 1120, 76, 42),
        baseBody(primaryBody, 80, 180, 346, 450, 20, tp),
        baseBody(secondaryBody, 467, 180, 346, 450, 20, tp),
        baseBody(tertiaryBody, 854, 180, 346, 450, 20, tp),
      ];
      break;
    case "big_number":
      elements = [
        baseTitle(80, 64, 1120, 76, 42),
        baseBody(statTexts[0]?.content || "42%", 80, 190, 340, 120, 74, ac, "left", "stat"),
        baseBody(primaryBody, 80, 320, 340, 220, 20, ts),
        baseBody(statTexts[1]?.content || "3.4×", 470, 190, 340, 120, 74, ac, "left", "stat"),
        baseBody(secondaryBody, 470, 320, 340, 220, 20, ts),
        baseBody(statTexts[2]?.content || "98%", 860, 190, 340, 120, 74, ac, "left", "stat"),
        baseBody(tertiaryBody, 860, 320, 340, 220, 20, ts),
      ];
      break;
    case "comparison":
      elements = [
        baseTitle(80, 64, 1120, 76, 42),
        baseBody("Текущее состояние\n\n" + primaryBody, 80, 176, 536, 460, 22, ts),
        baseBody("Целевая модель\n\n" + secondaryBody, 664, 176, 536, 460, 22, tp),
      ];
      break;
    case "quote":
      elements = [
        baseBody(`«${primaryBody.replace(/^«|»$/g, "")}»`, 120, 180, 1040, 260, 38, tp, "center", "quote"),
        baseBody(`— ${titleText}`, 220, 470, 840, 60, 22, ac, "center", "subtitle"),
      ];
      break;
    case "timeline":
      elements = [
        baseTitle(80, 64, 1120, 76, 42),
        existingDiagram
          ? { ...structuredClone(existingDiagram), x: 80, y: 215, width: 1120, height: 360 }
          : {
              id: generateId("el"),
              type: "diagram",
              variant: "process_steps",
              x: 80,
              y: 215,
              width: 1120,
              height: 360,
              zIndex: 2,
              nodes: [
                { id: generateId("n"), title: "Этап 1. Аудит", subtitle: primaryBody.slice(0, 70) },
                { id: generateId("n"), title: "Этап 2. Пилот", subtitle: secondaryBody.slice(0, 70) },
                { id: generateId("n"), title: "Этап 3. Запуск", subtitle: "Масштабирование на всю команду" },
              ],
            },
      ];
      break;
    case "text_media_left":
      elements = [
        baseTitle(80, 64, 1120, 76, 42),
        visualEl
          ? { ...structuredClone(visualEl), x: 80, y: 170, width: 540, height: 460 }
          : {
              id: generateId("el"),
              type: "chart",
              chartKind: "bar",
              title: "Динамика по кварталам",
              categories: ["Q1", "Q2", "Q3", "Q4"],
              series: [{ name: "Показатель", values: [24, 38, 52, 68] }],
              showLegend: false,
              showValues: true,
              x: 80,
              y: 170,
              width: 540,
              height: 460,
              zIndex: 2,
            },
        baseBody(primaryBody, 660, 180, 540, 440, 22, tp),
      ];
      break;
    case "chart_focus":
      elements = [
        baseTitle(80, 56, 1120, 70, 40),
        visualEl
          ? { ...structuredClone(visualEl), x: 80, y: 148, width: 1120, height: 420 }
          : {
              id: generateId("el"),
              type: "chart",
              chartKind: "bar",
              title: "Ключевые показатели",
              categories: ["Янв", "Фев", "Мар", "Апр", "Май"],
              series: [{ name: "Рост", values: [18, 25, 31, 44, 59] }],
              showLegend: true,
              showValues: true,
              x: 80,
              y: 148,
              width: 1120,
              height: 420,
              zIndex: 2,
            },
        baseBody(primaryBody, 80, 588, 1120, 76, 20, ts),
      ];
      break;
    case "metrics_and_chart":
      elements = [
        baseTitle(80, 64, 1120, 76, 42),
        baseBody(statTexts[0]?.content || "+42%", 80, 190, 400, 115, 76, ac, "left", "stat"),
        baseBody(primaryBody, 80, 325, 420, 285, 21, tp),
        visualEl
          ? { ...structuredClone(visualEl), x: 540, y: 170, width: 660, height: 460 }
          : {
              id: generateId("el"),
              type: "chart",
              chartKind: "area",
              title: "Рост ключевой метрики",
              categories: ["Q1", "Q2", "Q3", "Q4"],
              series: [{ name: "Факт", values: [18, 29, 44, 62] }],
              showLegend: false,
              showValues: true,
              x: 540,
              y: 170,
              width: 660,
              height: 460,
              zIndex: 2,
            },
      ];
      break;
    case "text_media_right":
    default:
      elements = [
        baseTitle(80, 64, 1120, 76, 42),
        baseBody(primaryBody, 80, 180, 520, 440, 22, tp),
        visualEl
          ? { ...structuredClone(visualEl), x: 640, y: 170, width: 560, height: 460 }
          : {
              id: generateId("el"),
              type: "chart",
              chartKind: "bar",
              title: "Структура результата",
              categories: ["Этап 1", "Этап 2", "Этап 3"],
              series: [{ name: "Прогресс", values: [30, 62, 88] }],
              showLegend: false,
              showValues: true,
              x: 640,
              y: 170,
              width: 560,
              height: 460,
              zIndex: 2,
            },
      ];
      break;
  }

  return {
    ...slide,
    layoutId: targetLayout,
    overflowWarning: undefined,
    elements,
  };
}
