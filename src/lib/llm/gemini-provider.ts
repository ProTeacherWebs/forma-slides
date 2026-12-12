import { z } from "zod";
import { LlmProviderError } from "@/lib/llm/provider-error";
import { extractJsonFromText } from "@/lib/llm/schemas";

export interface GeminiConfigInfo {
  configured: boolean;
  model: string;
}

export function getGeminiConfig(): GeminiConfigInfo {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || "";
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-4-hydrogen";
  return {
    configured: apiKey.length > 0,
    model,
  };
}

export async function callGeminiJson<T>({
  systemPrompt,
  userPrompt,
  schema,
  temperature = 0.4,
  signal,
  timeoutMs = 45000,
}: {
  systemPrompt: string;
  userPrompt: string;
  schema: z.ZodType<T>;
  temperature?: number;
  signal?: AbortSignal;
  timeoutMs?: number;
}): Promise<{ data: T; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || "";
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-4-hydrogen";

  if (!apiKey) {
    throw new LlmProviderError("GEMINI_API_KEY не задан", "gemini", 401, true);
  }

  if (signal?.aborted) {
    throw new DOMException("Запрос отменён пользователем", "AbortError");
  }

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onParentAbort = () => controller.abort();
  signal?.addEventListener("abort", onParentAbort, { once: true });

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      const retryable =
        res.status === 404 ||
        res.status === 408 ||
        res.status === 429 ||
        res.status >= 500;
      throw new LlmProviderError(
        `Gemini API (${res.status}): ${errBody.slice(0, 220) || res.statusText}`,
        "gemini",
        res.status,
        retryable
      );
    }

    const payload = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText =
      payload.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("") || "";

    if (!rawText.trim()) {
      throw new LlmProviderError(
        "Gemini вернул пустой ответ",
        "gemini",
        502,
        true
      );
    }

    try {
      const parsed = extractJsonFromText(rawText);
      const data = schema.parse(parsed);
      return { data, model };
    } catch (parseErr) {
      throw new LlmProviderError(
        `Некорректный JSON от Gemini: ${
          parseErr instanceof Error ? parseErr.message : String(parseErr)
        }`,
        "gemini",
        502,
        true
      );
    }
  } catch (err) {
    if (signal?.aborted) {
      throw new DOMException("Запрос отменён пользователем", "AbortError");
    }
    if (timedOut) {
      throw new LlmProviderError(
        `Таймаут ответа Gemini (${Math.round(timeoutMs / 1000)}с)`,
        "gemini",
        408,
        true
      );
    }
    if (err instanceof LlmProviderError) {
      throw err;
    }
    throw new LlmProviderError(
      err instanceof Error ? err.message : "Ошибка сети при обращении к Gemini",
      "gemini",
      503,
      true
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onParentAbort);
  }
}
