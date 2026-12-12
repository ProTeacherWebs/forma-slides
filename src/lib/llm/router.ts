import { z } from "zod";
import { ModelPreference } from "@/types/presentation";
import { callGeminiJson, getGeminiConfig } from "@/lib/llm/gemini-provider";
import { callGroqJson, getGroqConfig } from "@/lib/llm/groq-provider";
import {
  LlmNoProvidersError,
  LlmProviderError,
  LlmProviderId,
} from "@/lib/llm/provider-error";

export type LlmTaskType =
  | "outline"
  | "generate_slide"
  | "generate_theme"
  | "structure_doc"
  | "edit_deck"
  | "edit_slide"
  | "edit_block";

export interface RoutedLlmResult<T> {
  data: T;
  provider: LlmProviderId;
  model: string;
  usedFallback: boolean;
  fallbackReason?: string;
}

export function pickProviderOrder(
  task: LlmTaskType,
  preference: ModelPreference = "auto"
): LlmProviderId[] {
  if (preference === "gemini") return ["gemini", "groq"];
  if (preference === "groq") return ["groq", "gemini"];

  if (task === "edit_block" || task === "edit_slide") {
    return ["groq", "gemini"];
  }
  return ["gemini", "groq"];
}

export function formatProviderDisplayName(
  provider: LlmProviderId | "local",
  model?: string
): string {
  if (provider === "local") return "Локальный режим";
  if (provider === "gemini") {
    return model ? `Gemini (${model})` : "Gemini Hydrogen";
  }
  return model ? `Groq (${model})` : "Groq GPT";
}

function isAbortError(err: unknown): boolean {
  return (
    err instanceof Error &&
    (err.name === "AbortError" || err.message === "Aborted")
  );
}

export async function executeRoutedJson<T>({
  task,
  preference = "auto",
  systemPrompt,
  userPrompt,
  schema,
  temperature = 0.4,
  signal,
  timeoutMs = 45000,
}: {
  task: LlmTaskType;
  preference?: ModelPreference;
  systemPrompt: string;
  userPrompt: string;
  schema: z.ZodType<T>;
  temperature?: number;
  signal?: AbortSignal;
  timeoutMs?: number;
}): Promise<RoutedLlmResult<T>> {
  const geminiCfg = getGeminiConfig();
  const groqCfg = getGroqConfig();

  if (!geminiCfg.configured && !groqCfg.configured) {
    throw new LlmNoProvidersError();
  }

  const order = pickProviderOrder(task, preference);
  let fallbackReason: string | undefined;
  let lastError: Error | null = null;

  for (let i = 0; i < order.length; i++) {
    const provider = order[i];
    const isConfigured =
      provider === "gemini" ? geminiCfg.configured : groqCfg.configured;

    if (!isConfigured) {
      if (!fallbackReason) {
        fallbackReason =
          provider === "gemini"
            ? "GEMINI_API_KEY не задан — переключение на Groq"
            : "GROQ_API_KEY не задан — переключение на Gemini";
      }
      continue;
    }

    try {
      const res =
        provider === "gemini"
          ? await callGeminiJson({
              systemPrompt,
              userPrompt,
              schema,
              temperature,
              signal,
              timeoutMs,
            })
          : await callGroqJson({
              systemPrompt,
              userPrompt,
              schema,
              temperature,
              signal,
              timeoutMs,
            });

      return {
        data: res.data,
        provider,
        model: res.model,
        usedFallback: Boolean(fallbackReason),
        fallbackReason,
      };
    } catch (err) {
      if (isAbortError(err) || signal?.aborted) {
        throw err;
      }
      const msg = err instanceof Error ? err.message : String(err);
      lastError =
        err instanceof Error
          ? err
          : new LlmProviderError(msg, provider, undefined, true);
      if (!fallbackReason) {
        fallbackReason = `${
          provider === "gemini" ? "Gemini" : "Groq"
        }: ${msg.slice(0, 140)}`;
      }
    }
  }

  throw lastError || new LlmNoProvidersError();
}
