import { ModelPreference, Slide, ThemeDefinition } from "@/types/presentation";

export interface SseMetaPayload {
  mode: "llm" | "local";
  provider: "gemini" | "groq" | "local";
  model: string;
  providerLabel: string;
  usedFallback: boolean;
  fallbackReason?: string;
}

export interface SseOutlinePayload {
  title: string;
  totalSlides: number;
  slidesPlan: Array<{ index: number; title: string; layoutId: string }>;
}

export interface SseSlidePayload {
  index: number;
  totalSlides: number;
  slide: Slide;
  provider: "gemini" | "groq" | "local";
  model: string;
  providerLabel: string;
  usedFallback: boolean;
}

export interface SseDonePayload {
  title: string;
  totalSlides: number;
  provider: "gemini" | "groq" | "local";
  model: string;
  providerLabel: string;
  usedFallback: boolean;
  fallbackReason?: string;
}

export async function streamPresentationGeneration({
  payload,
  signal,
  onMeta,
  onOutline,
  onSlide,
  onDone,
  onError,
}: {
  payload: {
    topic: string;
    slideCount: number;
    themeId: string;
    theme?: ThemeDefinition;
    modelPreference: ModelPreference;
    sourceText?: string;
    materialMode?: "rework" | "preserve";
  };
  signal?: AbortSignal;
  onMeta?: (meta: SseMetaPayload) => void;
  onOutline?: (outline: SseOutlinePayload) => void;
  onSlide?: (slideEvent: SseSlidePayload) => void;
  onDone?: (done: SseDonePayload) => void;
  onError?: (message: string) => void;
}): Promise<void> {
  const res = await fetch("/api/ai/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(errText || `Ошибка сервера (${res.status})`);
  }

  if (!res.body) {
    throw new Error("Сервер не вернул поток данных");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  const processFrame = (frame: string) => {
    const lines = frame.split(/\r?\n/);
    let eventName = "message";
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) return;
    const rawData = dataLines.join("\n");
    try {
      const parsed = JSON.parse(rawData);
      if (eventName === "meta") onMeta?.(parsed as SseMetaPayload);
      else if (eventName === "outline") onOutline?.(parsed as SseOutlinePayload);
      else if (eventName === "slide") onSlide?.(parsed as SseSlidePayload);
      else if (eventName === "done") onDone?.(parsed as SseDonePayload);
      else if (eventName === "error") {
        const msg =
          typeof parsed?.message === "string"
            ? parsed.message
            : "Ошибка потоковой генерации";
        onError?.(msg);
      }
    } catch {
      // Ignore malformed chunk
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let sepIdx = buffer.indexOf("\n\n");
    while (sepIdx !== -1) {
      const frame = buffer.slice(0, sepIdx).trim();
      buffer = buffer.slice(sepIdx + 2);
      if (frame) processFrame(frame);
      sepIdx = buffer.indexOf("\n\n");
    }
  }

  if (buffer.trim()) {
    processFrame(buffer.trim());
  }
}
