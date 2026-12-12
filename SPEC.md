# Technical Specification (SPEC) — Веб-сервис «Forma»

## 1. Стек технологий и обоснование выбора

| Слой | Технология | Обоснование |
|---|---|---|
| **Framework** | Next.js 15 (App Router, React 19) | Единый проект для UI и серверных Route Handlers (SSE-стриминг, парсинг файлов, генерация PDF/PPTX) |
| **Язык** | TypeScript 5 (`strict: true`) | Единые контракты данных между UI, LLM-схемами и экспортёрами |
| **Стилизация** | Tailwind CSS v4 (`@tailwindcss/postcss`) | Быстрая работа с CSS-токенами из `DESIGN.md`, нативный `dark` режим |
| **Анимации** | `motion/react` | Анимация появления стримящихся слайдов, spring-индикаторы, тактильный отклик, `useReducedMotion` |
| **Иконки** | `@phosphor-icons/react` | Единая согласованная система иконок без `lucide-react` и ручных SVG |
| **State & History** | Zustand | Лёгкое управление состоянием редактора, стеком Undo/Redo и активным стримингом |
| **Хранение данных** | Dexie.js (IndexedDB) + LocalStorage | Не требует нативной компиляции C++ (в отличие от `better-sqlite3` на Windows/Node 24), поддерживает крупные бинарные медиа-блоки и снимки версий без ограничений 5 МБ |
| **Валидация** | Zod | Проверка структурированных ответов от Gemini/Groq, входных параметров API и импорта |
| **Импорт документов** | `mammoth`, `unpdf` (или `pdf-parse`), `jszip` + `fast-xml-parser` | Серверное извлечение текста из DOCX/PDF и точный разбор OOXML-разметки PPTX |
| **Экспорт PDF** | `pdfkit` (`serverExternalPackages`) | 100% векторный PDF с встраиванием `.ttf` кириллицы, выделяемым текстом и векторной графикой |
| **Экспорт PPTX** | `pptxgenjs` | Нативные редактируемые слайды, тексты, таблицы и редактируемые диаграммы PowerPoint |
| **E2E-тестирование** | Playwright (`@playwright/test`) | Проверка UI, адаптивности, стриминга, AI-правок и валидация файлов PDF/PPTX |

---

## 2. Структура проекта

```text
forma-slides/
├── DESIGN.md
├── PRD.md
├── SPEC.md
├── TASKS.md
├── PROGRESS.md
├── .env.example
├── .env.local                         # Не коммитится (секретные ключи)
├── next.config.ts                     # serverExternalPackages: ['pdfkit']
├── postcss.config.mjs                 # @tailwindcss/postcss
├── tsconfig.json
├── public/
│   └── fonts/                         # Локальные .ttf шрифты с кириллицей (Manrope, PT Serif, Onest, JetBrains Mono, Cormorant Garamond, Golos Text, Rubik, IBM Plex Sans, Lora)
├── src/
│   ├── app/
│   │   ├── layout.tsx                 # Корневой layout, подключение next/font, ThemeProvider
│   │   ├── globals.css                # Токены DESIGN.md и @font-face для шрифтов слайдов
│   │   ├── page.tsx                   # Главный экран: создание презентации, сетка проектов, история
│   │   ├── editor/[id]/page.tsx       # Визуальный и AI-редактор + Present Mode
│   │   └── api/
│   │       ├── ai/
│   │       │   ├── status/route.ts    # Проверка доступности ключей и текущих моделей
│   │       │   ├── generate/route.ts  # SSE-стриминг генерации слайдов
│   │       │   ├── edit/route.ts      # AI-редактирование (блок / слайд / вся презентация)
│   │       │   └── theme/route.ts     # Генерация кастомного стиля с WCAG AA проверкой
│   │       ├── import/
│   │       │   └── parse/route.ts     # Разбор текста, DOCX, PDF и PPTX
│   │       └── export/
│   │           ├── pdf/route.ts       # Векторный PDF через pdfkit
│   │           └── pptx/route.ts      # Редактируемый PPTX через pptxgenjs
│   ├── components/
│   │   ├── ui/                        # Базовые примитивы (Button, Slider, Dialog, Tabs, Toast)
│   │   ├── home/                      # Компоненты главной страницы (CreatorPanel, ProjectGrid, HistoryLog)
│   │   ├── editor/                    # Workspace: TopToolbar, SlideRail, SlideCanvas, ElementRenderer, FloatingTextToolbar, InspectorPanel, AiDiffModal, PresentOverlay
│   │   ├── charts/                    # Интерактивный рендерер SVG-чартов и редактор табличных данных
│   │   └── themes/                    # Галерея стилей и мастер создания темы по промпту
│   ├── lib/
│   │   ├── db/                        # Dexie схема (presentations, customThemes, projectVersions, activityHistory)
│   │   ├── llm/                       # gemini-provider.ts, groq-provider.ts, router.ts, prompts.ts, schemas.ts
│   │   ├── layout/                    # layout-catalog.ts (10 макетов), overflow-engine.ts, typography.ts
│   │   ├── themes/                    # 5 встроенных тем + contrast-checker.ts (WCAG AA)
│   │   ├── import/                    # docx-parser.ts, pdf-parser.ts, pptx-layout-parser.ts
│   │   ├── export/                    # pdf-exporter.ts, pptx-exporter.ts, chart-vector-drawer.ts
│   │   └── mock/                      # Моковые презентации для Шага 1 (UI-First)
│   ├── store/
│   │   └── editor-store.ts            # Zustand: текущий проект, выделение, Undo/Redo, стриминг, модель AI
│   └── types/
│       └── presentation.ts            # Единые TS-типы презентации, слайдов, элементов и diff-патчей
└── tests/
    └── e2e/                           # Playwright тесты
```

---

## 3. Конфигурация окружения и мульти-LLM маршрутизация

### 3.1. Переменные окружения (`.env.example`)
```env
# Google Gemini (основная модель семейства Hydrogen)
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-4-hydrogen

# Groq (OpenAI-совместимый API)
GROQ_API_KEY=your_groq_api_key_here
GROQ_BASE_URL=https://api.groq.com/openai/v1
GROQ_MODEL=openai/gpt-oss-120b
```

### 3.2. Таблица маршрутизации (`src/lib/llm/router.ts`)
В интерфейсе пользователь выбирает один из трёх режимов: `auto` (по умолчанию), `gemini`, `groq`.

| Задача | Режим `auto` (основной) | Автоматический fallback |
|---|---|---|
| Раскадровка и генерация 3–30 слайдов | `GEMINI_MODEL` (`gemini-4-hydrogen`) | `GROQ_MODEL` (`openai/gpt-oss-120b`) |
| Структурирование импортированного документа | `GEMINI_MODEL` | `GROQ_MODEL` |
| Подбор макета и данных для графиков | `GEMINI_MODEL` | `GROQ_MODEL` |
| Генерация кастомной темы оформления | `GEMINI_MODEL` | `GROQ_MODEL` |
| Точечная правка в AI-редакторе (`block` / `slide`) | `GROQ_MODEL` (минимальная задержка) | `GEMINI_MODEL` |
| Массовая правка всей презентации (`deck`) | `GEMINI_MODEL` | `GROQ_MODEL` |

**Условия срабатывания fallback:**
- Сетевая ошибка, таймаут (`> 25s` на запрос или `> 12s` на первый токен), HTTP `429` (rate limit), HTTP `5xx` или невалидный JSON после 1 retry.
- Если пользователь принудительно выбрал `gemini` или `groq`, сначала вызывается выбранный провайдер, а при сбое срабатывает fallback на второй (с возвратом поля `usedFallback: true` и `actualProvider` в метаданных ответа, чтобы UI показал честное уведомление).

---

## 4. Модель данных (Виртуальный холст `1280×720`)

Все элементы позиционируются в единой системе координат `1280 × 720` (пропорция `16:9`). Это гарантирует одинаковое отображение в браузере, при экспорте в векторный PDF (`0.75×` → `960 × 540 pt`) и в PPTX (`1/96` дюйма → `13.333" × 7.5"`).

```ts
export type SlideLayoutId =
  | 'title'
  | 'section'
  | 'text_media_right'
  | 'text_media_left'
  | 'two_columns'
  | 'three_columns'
  | 'big_number'
  | 'comparison'
  | 'quote'
  | 'timeline'
  | 'chart_focus'
  | 'freeform';

export type ElementType = 'text' | 'image' | 'chart' | 'table' | 'diagram' | 'shape';

export interface BaseElement {
  id: string;
  type: ElementType;
  x: number; // 0..1280
  y: number; // 0..720
  width: number;
  height: number;
  rotation?: number;
  zIndex: number;
  locked?: boolean;
}

export interface TextElement extends BaseElement {
  type: 'text';
  role: 'title' | 'subtitle' | 'body' | 'caption' | 'stat' | 'quote';
  content: string; // Чистый текст или базовое форматирование (списки/жирный/курсив/подчёркнутый по сегментам)
  style: {
    fontFamily: string;
    fontSize: number; // px на холсте 1280x720 (например 14..96)
    fontWeight: 400 | 500 | 600 | 700;
    fontStyle: 'normal' | 'italic';
    textDecoration: 'none' | 'underline';
    color: string;
    textAlign: 'left' | 'center' | 'right';
    lineHeight: number;
    listType?: 'none' | 'bullet' | 'numbered';
  };
}

export interface ChartElement extends BaseElement {
  type: 'chart';
  chartKind: 'bar' | 'line' | 'pie' | 'donut' | 'area';
  title: string;
  categories: string[];
  series: Array<{ name: string; values: number[]; color?: string }>;
  showLegend: boolean;
  showValues: boolean;
}

export interface TableElement extends BaseElement {
  type: 'table';
  headers: string[];
  rows: string[][];
  headerBgColor?: string;
  headerTextColor?: string;
}

export interface DiagramElement extends BaseElement {
  type: 'diagram';
  variant: 'process_steps' | 'hierarchy' | 'cycle';
  nodes: Array<{ id: string; title: string; subtitle?: string }>;
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string; // data:image/... или https://...
  alt: string;
  objectFit: 'cover' | 'contain';
  borderRadius?: number;
}

export interface ShapeElement extends BaseElement {
  type: 'shape';
  shapeKind: 'rect' | 'roundRect' | 'ellipse' | 'line';
  fillColor: string;
  strokeColor?: string;
  strokeWidth?: number;
  opacity?: number;
}
```

### Таблицы Dexie (IndexedDB `FormaDB`)
- `presentations`: `id`, `title`, `themeId`, `customThemeSnapshot`, `slides[]`, `createdAt`, `updatedAt`.
- `customThemes`: `id`, `name`, `prompt`, `definition` (`ThemeDefinition`), `createdAt`.
- `projectVersions`: `id`, `presentationId`, `label`, `trigger` (`auto_ai` | `auto_import` | `manual`), `slidesSnapshot`, `themeId`, `createdAt`.
- `activityHistory`: `id`, `presentationId`, `presentationTitle`, `action` (`created` | `imported` | `ai_edit` | `exported_pdf` | `exported_pptx` | `renamed` | `restored_version`), `summary`, `createdAt`.

---

## 5. Контракты API Route Handlers

### 5.1. `GET /api/ai/status`
Возвращает статус без раскрытия секретов:
```json
{
  "gemini": { "configured": true, "model": "gemini-4-hydrogen" },
  "groq": { "configured": true, "model": "openai/gpt-oss-120b" }
}
```

### 5.2. `POST /api/ai/generate` (SSE `text/event-stream`)
- **Вход:** `{ prompt?: string, sourceText?: string, mode: 'topic' | 'preserve' | 'rework', slideCount: number (3..30), themeId: string, language: string, modelPreference: 'auto' | 'gemini' | 'groq' }`
- **Поток событий SSE:**
  - `event: meta` → `{ provider, model, usedFallback }`
  - `event: outline` → `{ title, slides: [{ index, title, layoutId }] }`
  - `event: slide` → `{ index, slide: Slide }` (поочерёдно по мере генерации, уже прогнанный через `overflow-engine` и `typography.ts`)
  - `event: done` → `{ totalSlides, overflowSplitsCount }`
  - `event: error` → `{ message, code }`

### 5.3. `POST /api/ai/edit`
- **Вход:** `{ scope: 'block' | 'slide' | 'deck', instruction: string, presentation: PresentationPayload, targetSlideId?: string, targetElementId?: string, modelPreference }`
- **Выход:** `{ provider, usedFallback, summary: string, operations: PatchOperation[], previewSlides: Slide[] }`
- Клиент **не применяет** патч сразу: открывается модальное окно визуального diff «До и После». При подтверждении клиент сохраняет текущий массив `slides` в одну запись стека Undo (атомарный откат) и записывает контрольную точку в `projectVersions`.

### 5.4. `POST /api/ai/theme`
- **Вход:** `{ prompt: string, modelPreference }`
- **Выход:** `{ theme: ThemeDefinition, contrastAdjusted: boolean }` (серверный `contrast-checker.ts` гарантирует контраст текста на фоне `>= 4.5:1`).

### 5.5. `POST /api/import/parse`
- Принимает `multipart/form-data` (`file` + `preserveDesign?: boolean`).
- **DOCX:** `mammoth.extractRawText` → структурированные секции текста.
- **PDF:** извлечение текста постранично через `unpdf` / `pdf-parse`.
- **PPTX (выделенный модуль `src/lib/import/pptx-layout-parser.ts`):**
  - Распаковка архива через `jszip`, парсинг XML через `fast-xml-parser`.
  - Чтение `ppt/presentation.xml` (`p:sldSz` — перевод EMU `1 inch = 914400 EMU` в систему `1280×720`).
  - Разбор каждого `ppt/slides/slideN.xml` и его `_rels/slideN.xml.rels`: извлечение `p:sp` (координаты `a:off`, размеры `a:ext`, текст `a:t`, размер шрифта `sz/100`, цвет `srgbClr`, заливки `solidFill`), `p:tbl` (таблицы), `p:pic` (изображения из `ppt/media/` в base64 data URI).
  - Возврат готовых `Slide[]` с сохранённой вёрсткой, а также `extractedText` на случай, если пользователь захочет переработать контент через AI.

### 5.6. `POST /api/export/pdf`
- **Движок:** `pdfkit` (`PDFDocument({ size: [960, 540], margin: 0 })`).
- Коэффициент пересчёта: `k = 0.75` (`1280 * 0.75 = 960 pt`, `720 * 0.75 = 540 pt`).
- Перед рендером регистрируются все локальные `.ttf` шрифты из `public/fonts/` с полной поддержкой кириллицы.
- Текст выводится исключительно через `doc.text(...)` (никогда не растрируется).
- Таблицы, схемы и графики (`bar`, `line`, `pie`, `donut`, `area`) рисуются нативными векторными примитивами `pdfkit` (`rect`, `moveTo`, `lineTo`, `bezierCurveTo`, `arc` + текстовые подписи осей и легенды).
- Возвращает `application/pdf` с `Content-Disposition: attachment`.

### 5.7. `POST /api/export/pptx`
- **Движок:** `pptxgenjs`, макет `LAYOUT_WIDE` (`13.333" × 7.5"`).
- Пересчёт: `xInch = (x / 1280) * 13.333`, `yInch = (y / 720) * 7.5`, `pt = px * 0.75`.
- Каждый элемент маппится в нативный объект PowerPoint:
  - `text` → `slide.addText(runs, ...)` с поддержкой списков, выравнивания, цвета и шрифта.
  - `table` → `slide.addTable(rows, ...)` с нативными границами и цветами шапки.
  - `chart` → `slide.addChart(pptx.ChartType.bar | line | pie | doughnut | area, data, options)` — **нативная редактируемая диаграмма**.
  - `diagram` → комбинация `addShape` (блоки и соединительные стрелки) + `addText`.
  - `image` → `slide.addImage` (валидация/нормализация формата через `sharp` или прямое встраивание PNG/JPEG).

---

## 6. Движок переполнения и типографика

1. **`src/lib/layout/typography.ts`:**
   - Функция `formatTypography(text: string): string` расставляет неразрывный пробел `\u00A0` после русских и английских одно- и двухбуквенных предлогов, союзов и частиц (`в`, `и`, `к`, `о`, `с`, `у`, `а`, `на`, `по`, `из`, `за`, `от`, `до`, `не`, `ни`, `но`, `да`, `a`, `an`, `to`, `in`, `on`, `of`, `at`, `by`, `or`, `is`), а также перед коротким последним словом абзаца, предотвращая перенос одиночной буквы или предлога на следующую строку.
   - При редактировании в браузере хранится чистый текст, а типографическое форматирование применяется при отображении, расчёте переноса и экспорте.

2. **`src/lib/layout/overflow-engine.ts`:**
   - Работает и на клиенте (точное измерение в скрытом DOM-контейнере с теми же шрифтами), и на сервере (эвристический расчёт ширины глифов и строк).
   - При переполнении текстового блока выполняет последовательность:
     1. **Масштабирование шрифта:** плавно снижает `fontSize` в допустимых границах (например, для заголовков до `24px`, для основного текста до `13px`).
     2. **Рекомендация макета:** если текст всё равно не помещается, помечает слайд флагом `overflowWarning` и предлагает совместимый более просторный макет (например, `two_columns` вместо `text_media_right`).
     3. **Перенос на следующий слайд:** по кнопке в интерфейсе или автоматически при стриминге переносит избыточные абзацы/пункты на новый слайд «(продолжение)».

---

## 7. Архитектура визуального редактора

- **Прямое редактирование текста:** двойной клик или клик по выделенному текстовому блоку включает `contentEditable="true"` непосредственно на слайде. Над блоком появляется плавающая панель (`FloatingTextToolbar`) с `<input type="range">` для размера шрифта (`10–96px`), цифровым индикатором, кнопками B / I / U, выравниванием, переключением списка и палитрой цветов темы.
- **Drag & Drop и Resize:** реализованы на чистых Pointer Events (`onPointerDown` / `onPointerMove` / `onPointerUp`) с пересчётом экранных смещений через текущий `zoomScale` холста, магнитной привязкой (`snap <= 6px`) к осям центра слайда и границам соседних блоков и 8-точечным изменением размеров.
- **Атомарный Undo / Redo:** каждое завершённое перетаскивание, изменение шрифта (при отпускании ползунка), потеря фокуса текста или подтверждённый AI-патч кладут в стек истории ровно один снимок `slides[]`.

---

## 8. Особенности окружения и самопроверки

- **Windows PowerShell:** локальная политика запрещает выполнение `npm.ps1` / `npx.ps1`, поэтому в автоматизации и командах используются `npm.cmd` и `npx.cmd`.
- **План проверки в Playwright (Шаг 10):**
  1. Проверка главной страницы, переключения Light/Dark, адаптивности (`1440×900`, `375×812`) и отсутствия консольных ошибок.
  2. Проверка стриминговой генерации (тест обоих провайдеров — Gemini Hydrogen и Groq GPT — через переключатель модели в интерфейсе, фиксация SSE-событий).
  3. Проверка визуального редактора (inline-правка текста, изменение размера шрифта ползунком, Drag & Drop перемещение блока, проверка `overflow-engine`).
  4. Проверка AI-редактора (выбор области, проверка окна сравнения «до и после», применение, проверка отката одним нажатием Undo).
  5. Проверка экспорта: скачивание PDF и проверка наличия выделяемой кириллицы (через парсер PDF); скачивание PPTX (вплоть до 30 слайдов), распаковка ZIP и проверка наличия нативных XML-файлов `ppt/charts/chart1.xml`, `ppt/slides/slide30.xml` и кириллических строк.
