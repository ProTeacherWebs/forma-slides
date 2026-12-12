# PROGRESS.md — Состояние проекта «Forma»

> Файл используется для фиксации прогресса, архитектурных решений и контекста между этапами (включая правило сохранения состояния при достижении 60% контекста и выполнении `/compact`).

---

## Текущий статус
- **Завершён Шаг 1 (UI-First):** Инициализирован проект Next.js 15 + TypeScript + Tailwind v4, настроена дизайн-система (`DESIGN.md`), загружены 14 локальных `.ttf` шрифтов с кириллицей в `public/fonts/`, реализованы главный экран (`/`) и трёхпанельный редактор (`/editor/[id]`) + Present Mode на моковых данных.
- **Проверенные команды:** `npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build` (0 ошибок/предупреждений), smoke-проверка SSR для `/` и `/editor/deck-q3-review` (`HTTP 200`).
- **Следующий шаг:** **Шаг 2** — Локальное хранилище IndexedDB (`dexie`), управление проектами, журнал истории и стек `Undo / Redo` (ожидает подтверждения пользователя).

---

## Карта созданных файлов (Шаг 1)
- Конфигурация: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `.gitignore`, `.env.example`, `scripts/fetch-fonts.mjs`
- Локальные шрифты: `public/fonts/*.ttf` (14 файлов: Manrope, PT Serif, Onest, JetBrains Mono, Cormorant Garamond, Golos Text, Rubik, IBM Plex Sans, Lora)
- Стили и провайдеры: `src/app/globals.css`, `src/app/layout.tsx`, `src/components/providers/theme-provider.tsx`
- Типы, темы и макеты: `src/types/presentation.ts`, `src/lib/themes/builtin-themes.ts`, `src/lib/layout/layout-catalog.ts`, `src/lib/mock/mock-presentations.ts`, `src/lib/utils.ts`
- Стор: `src/store/workspace-store.ts`
- Главный экран: `src/app/page.tsx`, `src/components/ui/brand-mark.tsx`, `src/components/ui/model-switcher.tsx`, `src/components/home/home-header.tsx`, `src/components/home/creator-panel.tsx`, `src/components/home/project-grid.tsx`, `src/components/home/history-panel.tsx`
- Редактор: `src/app/editor/[id]/page.tsx`, `src/components/editor/editor-workspace.tsx`, `src/components/editor/slide-renderer.tsx`, `src/components/editor/top-toolbar.tsx`, `src/components/editor/slide-rail.tsx`, `src/components/editor/floating-text-toolbar.tsx`, `src/components/editor/inspector-panel.tsx`, `src/components/editor/ai-diff-preview-modal.tsx`, `src/components/editor/present-overlay.tsx`

---

## Принятые ключевые решения
1. **Идентичность и дизайн:** Продукт назван **Forma**. Светлая/тёмная база (`#F7F7F5` / `#111110`), единый акцент `#1D4ED8`, шрифты `Onest` и `JetBrains Mono`, иконки `@phosphor-icons/react`.
2. **Локальное хранилище (Шаг 2):** Dexie.js (IndexedDB) + LocalStorage для настроек.
3. **Мульти-LLM архитектура (Шаг 6/8):** `GEMINI_API_KEY` + `GEMINI_MODEL=gemini-4-hydrogen` и `GROQ_API_KEY` + `GROQ_BASE_URL` + `GROQ_MODEL=openai/gpt-oss-120b`.
4. **Единая координатная сетка слайда:** `1280 × 720` (`16:9`).
5. **Окружение Windows:** Для npm/npx в PowerShell используются `npm.cmd` и `npx.cmd`.

---

## Чекпоинт по шагам
- [x] **Этап 0:** Документация планирования (`DESIGN.md`, `PRD.md`, `SPEC.md`, `TASKS.md`, `PROGRESS.md`)
- [x] **Шаг 1:** Визуальный фундамент, дизайн-система и прототипы экранов (UI-First) + push на GitHub
- [ ] **Шаг 2:** Локальное хранилище (IndexedDB), управление проектами и история версий
- [ ] **Шаг 3:** Визуальный редактор холста, Drag & Drop, переполнение и типографика
- [ ] **Шаг 4:** Умные макеты, интерактивные чарты, таблицы, схемы и Present Mode
- [ ] **Шаг 5:** Стили оформления: 5 встроенных тем и генератор кастомных стилей
- [ ] **Шаг 6:** Мульти-LLM бэкенд (Gemini Hydrogen + Groq GPT) и SSE-стриминг
- [ ] **Шаг 7:** Создание из материалов и выделенный модуль импорта PPTX
- [ ] **Шаг 8:** Встроенный AI-редактор с выбором области, Diff «до/после» и атомарным Undo
- [ ] **Шаг 9:** Векторный экспорт в PDF и нативный редактируемый PPTX
- [ ] **Шаг 10:** Финальное тестирование (Playwright), аудит провайдеров и статистика проекта

---

## Журнал коммитов
- `02742ba` — docs: add DESIGN, PRD, SPEC, TASKS and PROGRESS for Forma
- *(Шаг 1 будет записан после коммита)*
