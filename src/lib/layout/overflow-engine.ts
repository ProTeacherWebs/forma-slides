import { Slide, SlideLayoutId, TextElement } from "@/types/presentation";
import { formatTypography } from "@/lib/layout/typography";

export interface ElementOverflowReport {
  elementId: string;
  measuredHeight: number;
  availableHeight: number;
  overflowPx: number;
  fitFontSize: number | null;
  suggestedLayoutId: SlideLayoutId | null;
  splitPreview: {
    keptText: string;
    overflowText: string;
  } | null;
}

export function getMinReadableFontSize(role: TextElement["role"]): number {
  if (role === "title") return 24;
  if (role === "stat") return 36;
  return 13;
}

function estimateTextHeight(
  element: TextElement,
  fontSize: number,
  contentOverride?: string
): number {
  const text = contentOverride ?? element.content;
  const lineHeightPx = fontSize * (element.style.lineHeight || 1.4);
  const avgCharWidth = fontSize * 0.54;
  const effectiveWidth =
    element.style.listType && element.style.listType !== "none"
      ? Math.max(80, element.width - 28)
      : Math.max(80, element.width);
  const charsPerLine = Math.max(8, Math.floor(effectiveWidth / avgCharWidth));

  const paragraphs = text.split("\n");
  let totalLines = 0;
  for (const p of paragraphs) {
    if (!p.trim()) {
      totalLines += 0.7;
      continue;
    }
    totalLines += Math.max(1, Math.ceil(p.length / charsPerLine));
  }
  return Math.ceil(totalLines * lineHeightPx);
}

let measureNode: HTMLDivElement | null = null;

function getMeasureNode(): HTMLDivElement | null {
  if (typeof document === "undefined") return null;
  if (!measureNode) {
    measureNode = document.createElement("div");
    measureNode.id = "__forma_measure_box";
    measureNode.setAttribute("aria-hidden", "true");
    measureNode.style.position = "fixed";
    measureNode.style.left = "-99999px";
    measureNode.style.top = "0";
    measureNode.style.visibility = "hidden";
    measureNode.style.pointerEvents = "none";
    measureNode.style.boxSizing = "border-box";
    measureNode.style.whiteSpace = "pre-wrap";
    measureNode.style.wordBreak = "normal";
    measureNode.style.overflowWrap = "break-word";
    measureNode.style.margin = "0";
    measureNode.style.padding = "0";
    document.body.appendChild(measureNode);
  }
  return measureNode;
}

export function measureTextHeightDom(
  element: TextElement,
  fontSizeOverride?: number,
  contentOverride?: string
): number {
  const fontSize = fontSizeOverride ?? element.style.fontSize;
  const raw = contentOverride ?? element.content;
  const node = getMeasureNode();
  if (!node) {
    return estimateTextHeight(element, fontSize, raw);
  }

  const isList = element.style.listType && element.style.listType !== "none";
  node.style.width = `${Math.max(40, element.width - (isList ? 28 : 0))}px`;
  node.style.fontFamily = element.style.fontFamily;
  node.style.fontSize = `${fontSize}px`;
  node.style.fontWeight = String(element.style.fontWeight);
  node.style.fontStyle = element.style.fontStyle;
  node.style.lineHeight = String(element.style.lineHeight);
  node.style.textAlign = element.style.textAlign;
  node.textContent = formatTypography(raw);

  return Math.ceil(node.scrollHeight);
}

function suggestAlternativeLayout(layoutId: SlideLayoutId): SlideLayoutId | null {
  switch (layoutId) {
    case "three_columns":
      return "two_columns";
    case "text_media_right":
    case "text_media_left":
      return "two_columns";
    case "title":
      return "section";
    case "two_columns":
      return "freeform";
    case "freeform":
      return null;
    default:
      return "two_columns";
  }
}

function computeSplitPreview(
  element: TextElement,
  availableHeight: number
): { keptText: string; overflowText: string } | null {
  const raw = element.content.trim();
  if (!raw) return null;

  // Сначала пробуем делить по абзацам, затем по предложениям, затем по словам
  let chunks = raw.split(/\n{2,}/).filter((c) => c.trim().length > 0);
  let joiner = "\n\n";

  if (chunks.length < 2) {
    chunks = raw.split("\n").filter((c) => c.trim().length > 0);
    joiner = "\n";
  }
  if (chunks.length < 2) {
    chunks = raw.split(/(?<=[.!?])\s+/).filter((c) => c.trim().length > 0);
    joiner = " ";
  }
  if (chunks.length < 2) {
    chunks = raw.split(/\s+/).filter(Boolean);
    joiner = " ";
  }
  if (chunks.length < 2) return null;

  let splitIdx = 1;
  for (let i = 1; i < chunks.length; i++) {
    const candidate = chunks.slice(0, i + 1).join(joiner);
    const h = measureTextHeightDom(element, element.style.fontSize, candidate);
    if (h <= availableHeight) {
      splitIdx = i + 1;
    } else {
      break;
    }
  }

  if (splitIdx >= chunks.length) {
    splitIdx = Math.max(1, chunks.length - 1);
  }

  const keptText = chunks.slice(0, splitIdx).join(joiner).trim();
  const overflowText = chunks.slice(splitIdx).join(joiner).trim();

  if (!keptText || !overflowText) return null;
  return { keptText, overflowText };
}

export function analyzeElementOverflow(
  element: TextElement,
  slide: Slide
): ElementOverflowReport | null {
  if (!element.content.trim()) return null;

  const measuredHeight = measureTextHeightDom(element);
  const tolerance = 4;
  if (measuredHeight <= element.height + tolerance) {
    return null;
  }

  const minFont = getMinReadableFontSize(element.role);
  let fitFontSize: number | null = null;
  for (let fs = element.style.fontSize - 1; fs >= minFont; fs--) {
    const h = measureTextHeightDom(element, fs);
    if (h <= element.height + tolerance) {
      fitFontSize = fs;
      break;
    }
  }

  return {
    elementId: element.id,
    measuredHeight,
    availableHeight: element.height,
    overflowPx: measuredHeight - element.height,
    fitFontSize,
    suggestedLayoutId: suggestAlternativeLayout(slide.layoutId),
    splitPreview: computeSplitPreview(element, element.height),
  };
}

export function analyzeSlideOverflow(
  slide: Slide
): Record<string, ElementOverflowReport> {
  const reports: Record<string, ElementOverflowReport> = {};
  for (const el of slide.elements) {
    if (el.type !== "text") continue;
    const report = analyzeElementOverflow(el, slide);
    if (report) {
      reports[el.id] = report;
    }
  }
  return reports;
}
