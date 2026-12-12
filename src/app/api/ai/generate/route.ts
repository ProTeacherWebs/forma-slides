import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { buildOutlinePrompts, buildSlideBatchPrompts } from "@/lib/llm/prompts";
import {
  executeRoutedJson,
  formatProviderDisplayName,
} from "@/lib/llm/router";
import {
  AiOutlineResponse,
  AiOutlineResponseSchema,
  AiSlideBatchResponseSchema,
} from "@/lib/llm/schemas";
import {
  buildLocalFallbackOutline,
  buildLocalFallbackSlide,
  buildSlideFromAiSpec,
} from "@/lib/llm/slide-builder";
import { normalizeTheme, resolveTheme } from "@/lib/themes/builtin-themes";
import { ThemeDefinition } from "@/types/presentation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GenerateRequestSchema = z.object({
  topic: z.string().trim().min(1).max(4000),
  slideCount: z.number().int().min(3).max(30),
  themeId: z.string().optional(),
  theme: z.unknown().optional(),
  modelPreference: z.enum(["auto", "gemini", "groq"]).optional(),
  sourceText: z.string().max(40000).optional(),
  materialMode: z.enum(["rework", "preserve"]).optional(),
});

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export async function POST(req: NextRequest) {
  let body: z.infer<typeof GenerateRequestSchema>;
  try {
    const raw = await req.json();
    const parsed = GenerateRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Некорректные параметры генерации презентации" },
        { status: 400 }
      );
    }
    body = parsed.data;
  } catch {
    return NextResponse.json(
      { error: "Ожидался корректный JSON" },
      { status: 400 }
    );
  }

  const resolvedTheme: ThemeDefinition =
    body.theme &&
    typeof body.theme === "object" &&
    "palette" in body.theme &&
    "typography" in body.theme
      ? normalizeTheme(body.theme as ThemeDefinition)
      : resolveTheme(body.themeId || "swiss-editorial");

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const sendEvent = (event: string, data: unknown) => {
        if (closed || req.signal.aborted) return;
        const chunk = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
        controller.enqueue(encoder.encode(chunk));
      };
      const closeStream = () => {
        if (!closed) {
          closed = true;
          controller.close();
        }
      };

      try {
        let localMode = false;
        let activeProvider: "gemini" | "groq" | "local" = "local";
        let activeModel = "local-generator";
        let usedFallback = false;
        let fallbackReason: string | undefined;

        let outline: AiOutlineResponse;

        try {
          const outlinePrompts = buildOutlinePrompts({
            topic: body.topic,
            slideCount: body.slideCount,
            sourceText: body.sourceText,
            materialMode: body.materialMode,
          });
          const routedOutline = await executeRoutedJson({
            task: "outline",
            preference: body.modelPreference ?? "auto",
            systemPrompt: outlinePrompts.systemPrompt,
            userPrompt: outlinePrompts.userPrompt,
            schema: AiOutlineResponseSchema,
            temperature: 0.4,
            signal: req.signal,
            timeoutMs: 45000,
          });

          outline = routedOutline.data;
          // Выравниваем строго под заказанный slideCount
          if (outline.slides.length > body.slideCount) {
            outline = {
              ...outline,
              slides: outline.slides.slice(0, body.slideCount),
            };
          } else if (outline.slides.length < body.slideCount) {
            const extra = buildLocalFallbackOutline(
              body.topic,
              body.slideCount,
              body.sourceText
            );
            outline = {
              ...outline,
              slides: [
                ...outline.slides,
                ...extra.slides.slice(outline.slides.length),
              ],
            };
          }
          outline.slides = outline.slides.map((s, idx) => ({
            ...s,
            index: idx,
          }));

          activeProvider = routedOutline.provider;
          activeModel = routedOutline.model;
          usedFallback = routedOutline.usedFallback;
          fallbackReason = routedOutline.fallbackReason;
        } catch (err) {
          if (req.signal.aborted) {
            closeStream();
            return;
          }
          localMode = true;
          usedFallback = true;
          fallbackReason =
            err instanceof Error
              ? err.message
              : "Провайдеры LLM недоступны, использован локальный генератор";
          outline = buildLocalFallbackOutline(
            body.topic,
            body.slideCount,
            body.sourceText
          );
        }

        const providerLabel = formatProviderDisplayName(
          activeProvider,
          activeModel
        );

        sendEvent("meta", {
          mode: localMode ? "local" : "llm",
          provider: activeProvider,
          model: activeModel,
          providerLabel,
          usedFallback,
          fallbackReason,
        });

        sendEvent("outline", {
          title: outline.deckTitle,
          totalSlides: outline.slides.length,
          slidesPlan: outline.slides,
        });

        const totalSlides = outline.slides.length;
        const batchSize = totalSlides > 15 ? 3 : 2;

        for (let i = 0; i < totalSlides; i += batchSize) {
          if (req.signal.aborted) {
            closeStream();
            return;
          }

          const batchPlan = outline.slides.slice(i, i + batchSize);

          if (!localMode) {
            try {
              const batchPrompts = buildSlideBatchPrompts({
                topic: body.topic,
                deckTitle: outline.deckTitle,
                batchPlan,
                totalSlides,
                sourceText: body.sourceText,
                materialMode: body.materialMode,
              });
              const routedBatch = await executeRoutedJson({
                task: "generate_slide",
                preference: body.modelPreference ?? "auto",
                systemPrompt: batchPrompts.systemPrompt,
                userPrompt: batchPrompts.userPrompt,
                schema: AiSlideBatchResponseSchema,
                temperature: 0.45,
                signal: req.signal,
                timeoutMs: 50000,
              });

              activeProvider = routedBatch.provider;
              activeModel = routedBatch.model;
              if (routedBatch.usedFallback) {
                usedFallback = true;
                fallbackReason = routedBatch.fallbackReason || fallbackReason;
              }

              for (const planItem of batchPlan) {
                if (req.signal.aborted) {
                  closeStream();
                  return;
                }
                const spec =
                  routedBatch.data.slides.find(
                    (s) => s.index === planItem.index
                  ) ||
                  routedBatch.data.slides[batchPlan.indexOf(planItem)] ||
                  buildLocalFallbackSlide(
                    planItem,
                    body.topic,
                    totalSlides,
                    body.sourceText,
                    body.materialMode
                  );

                const builtSlide = buildSlideFromAiSpec(
                  { ...spec, index: planItem.index },
                  resolvedTheme
                );

                sendEvent("slide", {
                  index: planItem.index,
                  totalSlides,
                  slide: builtSlide,
                  provider: routedBatch.provider,
                  model: routedBatch.model,
                  providerLabel: formatProviderDisplayName(
                    routedBatch.provider,
                    routedBatch.model
                  ),
                  usedFallback: routedBatch.usedFallback,
                });
              }
              continue;
            } catch {
              if (req.signal.aborted) {
                closeStream();
                return;
              }
              usedFallback = true;
            }
          }

          // Локальный или резервный батч-фоллбэк
          for (const planItem of batchPlan) {
            if (req.signal.aborted) {
              closeStream();
              return;
            }
            const fallbackSpec = buildLocalFallbackSlide(
              planItem,
              body.topic,
              totalSlides,
              body.sourceText,
              body.materialMode
            );
            const builtSlide = buildSlideFromAiSpec(fallbackSpec, resolvedTheme);
            sendEvent("slide", {
              index: planItem.index,
              totalSlides,
              slide: builtSlide,
              provider: activeProvider,
              model: activeModel,
              providerLabel: formatProviderDisplayName(
                activeProvider,
                activeModel
              ),
              usedFallback: true,
            });
            await delay(140, req.signal);
          }
        }

        sendEvent("done", {
          title: outline.deckTitle,
          totalSlides,
          provider: activeProvider,
          model: activeModel,
          providerLabel: formatProviderDisplayName(activeProvider, activeModel),
          usedFallback,
          fallbackReason,
        });
        closeStream();
      } catch (err) {
        if (!req.signal.aborted) {
          sendEvent("error", {
            message:
              err instanceof Error
                ? err.message
                : "Ошибка при потоковой генерации слайдов",
          });
        }
        closeStream();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
