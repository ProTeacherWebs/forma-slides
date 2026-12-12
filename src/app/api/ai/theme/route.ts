import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { buildThemePrompts } from "@/lib/llm/prompts";
import {
  executeRoutedJson,
  formatProviderDisplayName,
} from "@/lib/llm/router";
import { AiThemeResponseSchema } from "@/lib/llm/schemas";
import { generateThemeFromPrompt } from "@/lib/themes/theme-generator";

export const dynamic = "force-dynamic";

const ThemeRequestSchema = z.object({
  prompt: z.string().trim().min(1).max(600),
  modelPreference: z.enum(["auto", "gemini", "groq"]).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json();
    const parsed = ThemeRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Некорректный запрос для генерации стиля" },
        { status: 400 }
      );
    }

    const { prompt, modelPreference = "auto" } = parsed.data;
    const { systemPrompt, userPrompt } = buildThemePrompts(prompt);

    try {
      const routed = await executeRoutedJson({
        task: "generate_theme",
        preference: modelPreference,
        systemPrompt,
        userPrompt,
        schema: AiThemeResponseSchema,
        temperature: 0.5,
        signal: req.signal,
        timeoutMs: 25000,
      });

      const { theme, report } = generateThemeFromPrompt(prompt, {
        name: routed.data.name,
        fontPairId: routed.data.fontPairId,
        decorativeMotif: routed.data.decorativeMotif,
        cardRadius: routed.data.cardRadius,
        titleTransform: routed.data.titleTransform,
        titleAlign: routed.data.titleAlign,
        paletteOverride: {
          ...routed.data.palette,
          chartColors: routed.data.palette.chartColors,
        },
      });

      theme.description = routed.data.description || theme.description;

      return NextResponse.json({
        theme,
        report,
        provider: routed.provider,
        model: routed.model,
        providerLabel: formatProviderDisplayName(routed.provider, routed.model),
        usedFallback: routed.usedFallback,
        fallbackReason: routed.fallbackReason,
      });
    } catch (err) {
      const { theme, report } = generateThemeFromPrompt(prompt);
      const reason =
        err instanceof Error ? err.message : "LLM недоступна, применён локальный синтезатор";
      return NextResponse.json({
        theme,
        report,
        provider: "local",
        model: "local-synthesizer",
        providerLabel: "Локальный синтезатор",
        usedFallback: true,
        fallbackReason: reason,
      });
    }
  } catch {
    return NextResponse.json(
      { error: "Не удалось обработать JSON запроса" },
      { status: 400 }
    );
  }
}
