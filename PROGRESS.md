# PROGRESS.md — Состояние проекта «Forma»

> Файл используется для фиксации прогресса, архитектурных решений и контекста между этапами (включая правило сохранения состояния при достижении 60% контекста и выполнении `/compact`).

---

## Текущий статус
- **Завершён Шаг 2:** Подключено локальное хранилище IndexedDB (`dexie`) с 4 таблицами (`presentations`, `customThemes`, `projectVersions`, `activityHistory`), настроена персистентность UI-настроек в `localStorage`, добавлены фильтры/сортировка проектов, очистка/фильтрация журнала истории, модалка предпросмотра версий и полноценный стек `Undo / Redo` (`Ctrl+Z` / `Ctrl+Y` / `Ctrl+Shift+Z`).
- **Проверенные команды (Шаг 2):** `npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build` (0 ошибок/предупреждений).
- **Следующий шаг:** **Шаг 3** — Визуальный редактор холста, Drag & Drop + Resize, прямое редактирование текста и движок переполнения/типографики (ожидает подтверждения пользователя).

---

## Карта ключевых файлов (Шаги 1–2)
- Конфигурация: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `.env.example`, `public/fonts/*.ttf`
- Хранилище и настройки: `src/lib/db/forma-db.ts`, `src/lib/storage/ui-prefs.ts`, `src/components/providers/workspace-hydrator.tsx`, `src/store/workspace-store.ts`
- Главный экран: `src/app/page.tsx`, `src/components/home/home-header.tsx`, `src/components/home/creator-panel.tsx`, `src/components/home/project-grid.tsx`, `src/components/home/history-panel.tsx`
- Редактор: `src/app/editor/[id]/page.tsx`, `src/components/editor/editor-workspace.tsx`, `src/components/editor/slide-renderer.tsx`, `src/components/editor/top-toolbar.tsx`, `src/components/editor/slide-rail.tsx`, `src/components/editor/floating-text-toolbar.tsx`, `src/components/editor/inspector-panel.tsx`, `src/components/editor/ai-diff-preview-modal.tsx`, `src/components/editor/version-preview-modal.tsx`, `src/components/editor/present-overlay.tsx`

---

## Принятые ключевые решения
1. **Идентичность и дизайн:** Продукт назван **Forma**. Светлая/тёмная база (`#F7F7F5` / `#111110`), единый акцент `#1D4ED8`, шрифты `Onest` и `JetBrains Mono`, иконки `@phosphor-icons/react`.
2. **Локальное хранилище:** Dexie.js (`FormaSlidesDB` в IndexedDB) + `localStorage` для `forma-ui-prefs-v1` и одноразового флага `forma-db-seeded-v1`.
3. **Стек Undo/Redo:** хранит до 50 снимков `DeckSnapshot` по каждой презентации в `historyByDeck`; непрерывное изменение ползунка шрифта фиксирует 1 контрольную точку до начала перетаскивания.
4. **Мульти-LLM архитектура (Шаг 6/8):** `GEMINI_API_KEY` + `GEMINI_MODEL=gemini-4-hydrogen` и `GROQ_API_KEY` + `GROQ_BASE_URL` + `GROQ_MODEL=openai/gpt-oss-120b`.
5. **Окружение Windows:** Для npm/npx в PowerShell используются `npm.cmd` и `npx.cmd`.

---

## Чекпоинт по шагам
- [x] **Этап 0:** Документация планирования (`DESIGN.md`, `PRD.md`, `SPEC.md`, `TASKS.md`, `PROGRESS.md`)
- [x] **Шаг 1:** Визуальный фундамент, дизайн-система и прототипы экранов (UI-First) + push на GitHub
- [x] **Шаг 2:** Локальное хранилище (IndexedDB), управление проектами и история версий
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
- `4b9121d` — feat(step-1): initialize Next.js 15 app, anti-slop design system and visual UI prototype
- *(Шаг 2 будет записан после коммита)*
