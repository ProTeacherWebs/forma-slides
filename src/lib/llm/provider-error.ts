export type LlmProviderId = "gemini" | "groq";

export class LlmProviderError extends Error {
  readonly provider: LlmProviderId;
  readonly status?: number;
  readonly retryable: boolean;

  constructor(
    message: string,
    provider: LlmProviderId,
    status?: number,
    retryable = true
  ) {
    super(message);
    this.name = "LlmProviderError";
    this.provider = provider;
    this.status = status;
    this.retryable = retryable;
  }
}

export class LlmNoProvidersError extends Error {
  constructor(
    message = "Не заданы ключи GEMINI_API_KEY и GROQ_API_KEY в .env.local"
  ) {
    super(message);
    this.name = "LlmNoProvidersError";
  }
}
