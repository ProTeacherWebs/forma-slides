import { z } from "zod";
import { LlmProviderError } from "@/lib/llm/provider-error";
import { extractJsonFromText } from "@/lib/llm/schemas";

export interface GroqConfigInfo {
  configured: boolean;
  model: string;
  baseUrl: string;
}

export function getGroqConfig(): GroqConfigInfo {
  const apiKey = process.env.GROQ_API_KEY?.trim() || "";
  const baseUrl =
    process.env.GROQ_BASE_URL?.trim() || "https://api.groq.com/openai/v1";
  const model = process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b";
  return {
    configured: apiKey.length > 0,
    model,
    baseUrl,
  };
}

async function fetchGroqCompletion({
  url,
  apiKey,
  model,
  systemPrompt,
  userPrompt,
  temperature,
  useResponseFormat,
  signal,
}: {
  url: string;
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  temperature: number;
  useResponseFormat: boolean;
  signal: AbortSignal;
}) {
  const body: Record<string, unknown> = {
    model,
    temperature,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  };
  if (useResponseFormat) {
    body.response_format = { type: "json_object" };
  }

  return fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    signal,
    body: JSON.stringify(body),
  });
}

export async function callGroqJson<T>({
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
  const apiKey = process.env.GROQ_API_KEY?.trim() || "";
  const baseUrl =
    process.env.GROQ_BASE_URL?.trim() || "https://api.groq.com/openai/v1";
  const model = process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b";

  if (!apiKey) {
    throw new LlmProviderError("GROQ_API_KEY не задан", "groq", 401, true);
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

  const url = `${baseUrl.replace(/\/$/, "")}/chat/completions`;

  try {
    let res = await fetchGroqCompletion({
      url,
      apiKey,
      model,
      systemPrompt,
      userPrompt,
      temperature,
      useResponseFormat: true,
      signal: controller.signal,
    });

    if (res.status === 400) {
      res = await fetchGroqCompletion({
        url,
        apiKey,
        model,
        systemPrompt,
        userPrompt,
        temperature,
        useResponseFormat: false,
        signal: controller.signal,
      });
    }

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      const retryable =
        res.status === 404 ||
        res.status === 408 ||
        res.status === 429 ||
        res.status >= 500;
      throw new LlmProviderError(
        `Groq API (${res.status}): ${errBody.slice(0, 220) || res.statusText}`,
        "groq",
        res.status,
        retryable
      );
    }

    const payload = (await res.json()) as {
      choices?: Array<{
        message?: { content?: string };
      }>;
    };

    const rawText = payload.choices?.[0]?.message?.content || "";
    if (!rawText.trim()) {
      throw new LlmProviderError("Groq вернул пустой ответ", "groq", 502, true);
    }

    try {
      const parsed = extractJsonFromText(rawText);
      const data = schema.parse(parsed);
      return { data, model };
    } catch (parseErr) {
      throw new LlmProviderError(
        `Некорректный JSON от Groq: ${
          parseErr instanceof Error ? parseErr.message : String(parseErr)
        }`,
        "groq",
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
        `Таймаут ответа Groq (${Math.round(timeoutMs / 1000)}с)`,
        "groq",
        408,
        true
      );
    }
    if (err instanceof LlmProviderError) {
      throw err;
    }
    throw new LlmProviderError(
      err instanceof Error ? err.message : "Ошибка сети при обращении к Groq",
      "groq",
      503,
      true
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onParentAbort);
  }
}
