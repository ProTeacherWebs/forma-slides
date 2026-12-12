import { z } from "zod";
import { SlideLayoutId } from "@/types/presentation";

export const ALLOWED_LAYOUTS = [
  "title",
  "section",
  "text_media_right",
  "text_media_left",
  "two_columns",
  "three_columns",
  "big_number",
  "comparison",
  "quote",
  "timeline",
  "chart_focus",
  "metrics_and_chart",
] as const;

export function normalizeAiLayoutId(raw: string): SlideLayoutId {
  const cleaned = raw.trim().toLowerCase() as SlideLayoutId;
  if ((ALLOWED_LAYOUTS as readonly string[]).includes(cleaned)) {
    return cleaned;
  }
  return "two_columns";
}

export function extractJsonFromText(raw: string): unknown {
  const trimmed = (raw || "").trim();
  if (!trimmed) {
    throw new Error("Модель вернула пустой ответ");
  }

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    const firstObj = candidate.indexOf("{");
    const lastObj = candidate.lastIndexOf("}");
    if (firstObj !== -1 && lastObj > firstObj) {
      return JSON.parse(candidate.slice(firstObj, lastObj + 1));
    }
    const firstArr = candidate.indexOf("[");
    const lastArr = candidate.lastIndexOf("]");
    if (firstArr !== -1 && lastArr > firstArr) {
      return JSON.parse(candidate.slice(firstArr, lastArr + 1));
    }
    throw new Error("Не удалось распарсить JSON из ответа модели");
  }
}

export const AiOutlineSlideSchema = z.object({
  index: z.number().int().min(0),
  title: z.string().min(1),
  layoutId: z.string().min(1),
  visualHint: z.string().optional(),
  summary: z.string().optional(),
});

export type AiOutlineSlide = z.infer<typeof AiOutlineSlideSchema>;

export const AiOutlineResponseSchema = z.object({
  deckTitle: z.string().min(1),
  slides: z.array(AiOutlineSlideSchema).min(1),
});

export type AiOutlineResponse = z.infer<typeof AiOutlineResponseSchema>;

export const AiStatItemSchema = z.object({
  value: z.string().min(1),
  label: z.string().min(1),
});

export const AiChartSchema = z.object({
  kind: z.enum(["bar", "line", "pie", "donut", "area"]),
  title: z.string().min(1),
  categories: z.array(z.string()).min(2),
  series: z
    .array(
      z.object({
        name: z.string().min(1),
        values: z.array(z.number()),
      })
    )
    .min(1),
});

export const AiTableSchema = z.object({
  headers: z.array(z.string()).min(2),
  rows: z.array(z.array(z.string())).min(1),
});

export const AiDiagramSchema = z.object({
  variant: z.enum(["process_steps", "hierarchy", "cycle"]),
  nodes: z
    .array(
      z.object({
        title: z.string().min(1),
        subtitle: z.string().optional(),
      })
    )
    .min(2),
});

export const AiSlideContentSchema = z.object({
  index: z.number().int().min(0),
  layoutId: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  bodyBlocks: z.array(z.string()).optional(),
  bullets: z.array(z.string()).optional(),
  stats: z.array(AiStatItemSchema).optional(),
  quote: z
    .object({
      text: z.string().min(1),
      author: z.string().optional(),
    })
    .optional(),
  chart: AiChartSchema.optional(),
  table: AiTableSchema.optional(),
  diagram: AiDiagramSchema.optional(),
  notes: z.string().optional(),
});

export type AiSlideContent = z.infer<typeof AiSlideContentSchema>;

export const AiSlideBatchResponseSchema = z.object({
  slides: z.array(AiSlideContentSchema).min(1),
});

export type AiSlideBatchResponse = z.infer<typeof AiSlideBatchResponseSchema>;

export const AiThemeResponseSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  palette: z.object({
    background: z.string().min(4),
    surface: z.string().min(4),
    textPrimary: z.string().min(4),
    textSecondary: z.string().min(4),
    accent: z.string().min(4),
    border: z.string().min(4),
    chartColors: z.array(z.string().min(4)).min(3),
  }),
  fontPairId: z.string().optional(),
  decorativeMotif: z
    .enum([
      "swiss_rules",
      "studio_frame",
      "editorial_double_rule",
      "constructivist_corner",
      "nordic_band",
    ])
    .optional(),
  cardRadius: z.number().min(0).max(16).optional(),
  titleTransform: z.enum(["none", "uppercase"]).optional(),
  titleAlign: z.enum(["left", "center"]).optional(),
});

export type AiThemeResponse = z.infer<typeof AiThemeResponseSchema>;
