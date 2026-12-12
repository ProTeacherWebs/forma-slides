# PROGRESS.md — Состояние проекта «Forma»

> Файл используется для фиксации прогресса, архитектурных решений и контекста между этапами (правило 60% контекста + команда `/compact`).

---

## Текущий статус (после Шага 6)
- **Завершены Шаги 1–6:**
  - **Шаг 1 (UI-First):** Next.js 15 + Tailwind v4, дизайн-система `DESIGN.md`, 14 локальных `.ttf` шрифтов с кириллицей в `public/fonts/`, главный экран (`/`) и трёхпанельный редактор (`/editor/[id]`), репозиторий на GitHub (`ProTeacherWebs/forma-slides`).
  - **Шаг 2 (Persistence & History):** Dexie (`FormaSlidesDB` в IndexedDB: `presentations`, `customThemes`, `projectVersions`, `activityHistory`), UI-настройки в `localStorage`, фильтры/сортировка проектов, журнал истории, предпросмотр версий и стек `Undo / Redo` (до 50 шагов, `Ctrl+Z` / `Ctrl+Y`).
  - **Шаг 3 (Canvas & Typography):** прямое inline-редактирование текста по клику, `FloatingTextToolbar` с ползунком `10–96px`, B/I/U, списками и цветами, Drag & Drop и 8-точечный Resize на Pointer Events с магнитными направляющими, `typography.ts` (неразрывные пробелы, запрет висячей буквы) и `overflow-engine.ts` (автоподгонка шрифта, смена макета, перенос на новый слайд).
  - **Шаг 4 (Layouts, Charts, Tables, Diagrams, Present):** 12 умных макетов с сохранением визуальных данных при `reflowSlideToLayout`, интерактивные SVG-чарты (`SlideChart` с hover-tooltip) + `ChartEditorModal`, inline-редактируемые таблицы (`SlideTable` + быстрые +/- строки и колонки), 3 типа блок-схем (`process_steps`, `hierarchy`, `cycle` + `DiagramEditorModal`), загрузчик/сжатие изображений (`ImageEditorModal`), настройка фигур (`FloatingElementToolbar`) и улучшенный `PresentOverlay` (Fullscreen API, прогресс-бар, авто-скрытие панели, клик-навигация).
  - **Шаг 5 (Themes & Contrast Studio):** расширенная схема `ThemeDefinition`, 5 встроенных тем с перестройкой композиции и декоративных мотивов, `contrast-checker.ts` (WCAG AA), `apply-theme.ts` с масштабированием и контролем переполнения, `theme-generator.ts` и `CustomThemeModal`.
  - **Шаг 6 (Multi-LLM & SSE Streaming):** созданы провайдеры `gemini-provider.ts` (`GEMINI_MODEL=gemini-4-hydrogen`) и `groq-provider.ts` (`GROQ_BASE_URL=https://api.groq.com/openai/v1`, `GROQ_MODEL=openai/gpt-oss-120b`), Zod-схемы (`schemas.ts`), промпты (`prompts.ts`), маршрутизатор `router.ts` с автоматическим fallback, эндпоинты `GET /api/ai/status`, `POST /api/ai/theme` и потоковый SSE-генератор `POST /api/ai/generate` (`slide-builder.ts` с прогоном через типографику и контроль переполнения + локальный резерв), а также клиентский SSE-потребитель (`sse-client.ts`), прогресс-бар с кнопкой «Остановить» и индикаторы готовности моделей в `ModelSwitcher`.
- **Проверенные команды (Шаг 6):** `npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build` (0 ошибок и 0 предупреждений).
- **Следующий шаг:** **Шаг 7** — Создание презентаций из документов (DOCX, PDF, текст) и выделенный модуль импорта PPTX с сохранением исходного дизайна и вёрстки.

---

## Карта ключевых файлов проекта
- **Конфигурация и шрифты:** `package.json`, `tsconfig.json`, `next.config.ts` (`serverExternalPackages: ["pdfkit"]`), `postcss.config.mjs`, `eslint.config.mjs`, `.env.example`, `.env.local`, `public/fonts/*.ttf` (14 файлов)
- **LLM и API-роуты:** `src/lib/llm/provider-error.ts`, `src/lib/llm/schemas.ts`, `src/lib/llm/gemini-provider.ts`, `src/lib/llm/groq-provider.ts`, `src/lib/llm/prompts.ts`, `src/lib/llm/router.ts`, `src/lib/llm/slide-builder.ts`, `src/lib/llm/sse-client.ts`, `src/app/api/ai/status/route.ts`, `src/app/api/ai/theme/route.ts`, `src/app/api/ai/generate/route.ts`
- **Типы и стор:** `src/types/presentation.ts`, `src/store/workspace-store.ts`, `src/lib/db/forma-db.ts`, `src/lib/storage/ui-prefs.ts`, `src/components/providers/workspace-hydrator.tsx`, `src/components/providers/theme-provider.tsx`
- **Вёрстка и темы:** `src/lib/layout/typography.ts`, `src/lib/layout/overflow-engine.ts`, `src/lib/layout/layout-catalog.ts` (12 макетов), `src/lib/themes/builtin-themes.ts` (5 тем + `getThemeCardStyle` + `normalizeTheme`), `src/lib/themes/contrast-checker.ts`, `src/lib/themes/apply-theme.ts`, `src/lib/themes/theme-generator.ts`
- **Главный экран:** `src/app/page.tsx`, `src/components/home/home-header.tsx`, `src/components/home/creator-panel.tsx`, `src/components/home/project-grid.tsx`, `src/components/home/history-panel.tsx`, `src/components/ui/brand-mark.tsx`, `src/components/ui/model-switcher.tsx`
- **Редактор:** `src/app/editor/[id]/page.tsx`, `src/components/editor/editor-workspace.tsx`, `src/components/editor/slide-renderer.tsx`, `src/components/editor/top-toolbar.tsx`, `src/components/editor/slide-rail.tsx`, `src/components/editor/floating-text-toolbar.tsx`, `src/components/editor/floating-element-toolbar.tsx`, `src/components/editor/inspector-panel.tsx`, `src/components/editor/custom-theme-modal.tsx`, `src/components/editor/slide-table.tsx`, `src/components/editor/slide-diagram.tsx`, `src/components/editor/diagram-editor-modal.tsx`, `src/components/editor/image-editor-modal.tsx`, `src/components/editor/ai-diff-preview-modal.tsx`, `src/components/editor/version-preview-modal.tsx`, `src/components/editor/present-overlay.tsx`
- **Чарты:** `src/components/charts/slide-chart.tsx`, `src/components/charts/chart-editor-modal.tsx`

---

## Важные технические заметки для следующих шагов (после `/compact`)
1. **Окружение Windows:** в PowerShell использовать строго `npm.cmd` и `npx.cmd` (`npm.ps1` заблокирован ExecutionPolicy). Перед `next build` останавливать фоновый `next dev`, чтобы избежать блокировки `.next`.
2. **Единая сетка слайда:** `1280×720` (`16:9`).
3. **Ключи `.env` (для Шага 6 и 8):** `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-4-hydrogen`, `GROQ_API_KEY`, `GROQ_BASE_URL=https://api.groq.com/openai/v1`, `GROQ_MODEL=openai/gpt-oss-120b`.
4. **Обязательные требования экспорта (Шаг 9):** никакого растра/скриншотов; PDF — векторный (`pdfkit`, `960×540 pt`, локальные `.ttf` из `public/fonts/`); PPTX — `pptxgenjs` (`LAYOUT_WIDE`) с нативными редактируемыми текстами, таблицами и диаграммами (`addChart`).

---

## Чекпоинт по шагам
- [x] **Этап 0:** Документация планирования (`DESIGN.md`, `PRD.md`, `SPEC.md`, `TASKS.md`, `PROGRESS.md`)
- [x] **Шаг 1:** Визуальный фундамент, дизайн-система и прототипы экранов (UI-First) + push на GitHub
- [x] **Шаг 2:** Локальное хранилище (IndexedDB), управление проектами и история версий
- [x] **Шаг 3:** Визуальный редактор холста, Drag & Drop, переполнение и типографика
- [x] **Шаг 4:** Умные макеты, интерактивные чарты, таблицы, схемы и Present Mode
- [x] **Шаг 5:** Стили оформления: 5 встроенных тем и генератор кастомных стилей
- [x] **Шаг 6:** Мульти-LLM бэкенд (Gemini Hydrogen + Groq GPT) и SSE-стриминг
- [ ] **Шаг 7:** Создание из материалов и выделенный модуль импорта PPTX
- [ ] **Шаг 8:** Встроенный AI-редактор с выбором области, Diff «до/после» и атомарным Undo
- [ ] **Шаг 9:** Векторный экспорт в PDF и нативный редактируемый PPTX
- [ ] **Шаг 10:** Финальное тестирование (Playwright), аудит провайдеров и статистика проекта

---

## Журнал коммитов
- `02742ba` — docs: add DESIGN, PRD, SPEC, TASKS and PROGRESS for Forma
- `4b9121d` — feat(step-1): initialize Next.js 15 app, anti-slop design system and visual UI prototype
- `4622259` — feat(step-2): add IndexedDB persistence with Dexie, project history, version preview and Undo/Redo stack
- `cf66532` — feat(step-3): add inline text editing, font slider toolbar, pointer Drag & Drop/Resize, typography and overflow engine
- `8d016c3` — feat(step-4): add 12 smart layouts, interactive SVG charts, editable tables, diagrams, image uploader and present mode
- `ad03da0` — feat(step-5): 5 architectural themes, WCAG AA contrast checker, custom theme studio
- *(Шаг 6 фиксируется коммитом)*
