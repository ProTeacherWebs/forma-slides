import { AiOutlineSlide, ALLOWED_LAYOUTS } from "@/lib/llm/schemas";

export function buildOutlinePrompts({
  topic,
  slideCount,
  sourceText,
  materialMode,
}: {
  topic: string;
  slideCount: number;
  sourceText?: string;
  materialMode?: "rework" | "preserve";
}): { systemPrompt: string; userPrompt: string } {
  const systemPrompt = `Ты — архитектор деловых и редакционных презентаций сервиса Forma.
Твоя задача — спроектировать логичную раскадровку презентации строго в JSON без какого-либо текста до или после JSON.

Доступные значения layoutId:
${ALLOWED_LAYOUTS.join(", ")}.

Правила:
1. Количество слайдов в массиве slides должно быть строго равно ${slideCount}. Индексы от 0 до ${slideCount - 1}.
2. Слайд с index=0 обязательно имеет layoutId="title".
3. Чередуй композиции (big_number, text_media_right, text_media_left, two_columns, three_columns, comparison, chart_focus, metrics_and_chart, timeline, quote, section), чтобы слайды не выглядели однообразно.
4. Отвечай на языке запроса пользователя (если запрос на русском — весь контент на русском).
5. Формат JSON:
{
  "deckTitle": "Название презентации",
  "slides": [
    {
      "index": 0,
      "title": "Заголовок слайда",
      "layoutId": "title",
      "visualHint": "Кратко какой визуал или график уместен",
      "summary": "Ключевая мысль слайда"
    }
  ]
}`;

  const materialPart = sourceText?.trim()
    ? `\n\nИсходный материал пользователя:\n"""\n${sourceText.slice(0, 24000)}\n"""\nРежим обработки: ${
        materialMode === "preserve"
          ? "СОХРАНЯТЬ исходные формулировки автора, аккуратно распределяя разделы по слайдам без переписывания."
          : "ПЕРЕРАБОТАТЬ И СТРУКТУРИРОВАТЬ материал в тезисы, метрики, сравнения и графики."
      }`
    : "";

  const userPrompt = `Тема / запрос: "${topic}"
Количество слайдов: ${slideCount}${materialPart}

Верни только JSON-объект строго по схеме.`;

  return { systemPrompt, userPrompt };
}

export function buildSlideBatchPrompts({
  topic,
  deckTitle,
  batchPlan,
  totalSlides,
  sourceText,
  materialMode,
}: {
  topic: string;
  deckTitle: string;
  batchPlan: AiOutlineSlide[];
  totalSlides: number;
  sourceText?: string;
  materialMode?: "rework" | "preserve";
}): { systemPrompt: string; userPrompt: string } {
  const systemPrompt = `Ты — редактор слайдов презентации Forma. Верни строго JSON без пояснений.
Формат ответа:
{
  "slides": [
    {
      "index": number,
      "layoutId": string,
      "title": string,
      "subtitle": string (опционально),
      "bodyBlocks": string[] (до 3 коротких абзацев, каждый до 260 символов),
      "bullets": string[] (3-5 ёмких тезисов),
      "stats": [{"value": "+34%", "label": "Рост конверсии"}] (для big_number и metrics_and_chart — 1..3 метрики),
      "quote": {"text": "...", "author": "..."} (для quote),
      "chart": {
        "kind": "bar" | "line" | "pie" | "donut" | "area",
        "title": "Заголовок графика",
        "categories": ["Q1", "Q2", "Q3", "Q4"],
        "series": [{"name": "Показатель", "values": [12, 18, 25, 34]}]
      } (для chart_focus, metrics_and_chart, text_media_right, text_media_left),
      "table": {
        "headers": ["Критерий", "Вариант А", "Вариант Б"],
        "rows": [["Скорость", "2 дн.", "6 ч."]]
      } (можно для comparison или chart_focus),
      "diagram": {
        "variant": "process_steps" | "hierarchy" | "cycle",
        "nodes": [{"title": "Этап 1", "subtitle": "Краткое описание"}]
      } (для timeline — 3-4 узла),
      "notes": "Краткая заметка спикера"
    }
  ]
}

Требования к плотности:
- Текст не должен переполнять слайд (заголовок до 70 символов, каждый абзац или колонка до 220 символов).
- Не оставляй пустых массивов — заполняй поля, релевантные выбранному layoutId.
- Для числовых графиков используй осмысленные реалистичные числа.`;

  const sourceHint = sourceText?.trim()
    ? `\n\nФрагмент исходных материалов (режим: ${
        materialMode === "preserve"
          ? "максимально сохраняй исходные формулировки без искажения"
          : "структурируй и оформи тезисы"
      }):\n"""\n${sourceText.slice(0, 16000)}\n"""`
    : "";

  const userPrompt = `Презентация: "${deckTitle}" (тема: "${topic}", всего слайдов: ${totalSlides}).
Сгенерируй детальное содержимое строго для следующих слайдов:
${JSON.stringify(batchPlan, null, 2)}${sourceHint}

Верни только JSON-объект { "slides": [...] } с сохранением index каждого слайда из списка.`;

  return { systemPrompt, userPrompt };
}

export function buildThemePrompts(prompt: string): {
  systemPrompt: string;
  userPrompt: string;
} {
  const systemPrompt = `Ты — арт-директор дизайн-системы Forma. Создай по текстовому описанию пользователя строгую, читаемую тему оформления презентации без дешёвых фиолетово-неоновых AI-градиентов.
Верни строго JSON по схеме:
{
  "name": "Короткое название (2-3 слова)",
  "description": "Краткое описание характера стиля",
  "palette": {
    "background": "#HEX",
    "surface": "#HEX",
    "textPrimary": "#HEX (контраст к background и surface >= 4.5:1)",
    "textSecondary": "#HEX (контраст к background и surface >= 4.5:1)",
    "accent": "#HEX (контраст к background >= 3.0:1)",
    "border": "#HEX",
    "chartColors": ["#HEX", "#HEX", "#HEX", "#HEX", "#HEX"]
  },
  "fontPairId": "manrope-ptserif" | "onest-onest" | "cormorant-golos" | "rubik-ibm" | "golos-lora" | "manrope-ibm",
  "decorativeMotif": "swiss_rules" | "studio_frame" | "editorial_double_rule" | "constructivist_corner" | "nordic_band",
  "cardRadius": 0 | 4 | 6 | 8 | 10 | 12,
  "titleTransform": "none" | "uppercase",
  "titleAlign": "left" | "center"
}`;

  const userPrompt = `Запрос пользователя на стиль оформления: "${prompt}"
Верни только JSON.`;

  return { systemPrompt, userPrompt };
}
