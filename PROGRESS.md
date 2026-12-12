# PROGRESS.md — Состояние проекта «Forma»

> Файл используется для фиксации прогресса, архитектурных решений и контекста между этапами (включая правило сохранения состояния при достижении 60% контекста и выполнении `/compact`).

---

## Текущий статус
- **Завершён Шаг 3:** Реализован интерактивный визуальный редактор:
  - прямое редактирование текста по клику на слайде (`contentEditable` без отдельных форм);
  - расширенная плавающая панель форматирования (`FloatingTextToolbar` с ползунком `10–96px`, B/I/U, списками `bullet`/`numbered`, выравниванием, свотчами цветов темы и пикером, слоями и дублированием) + `FloatingElementToolbar` для не-текстовых элементов;
  - Drag & Drop и 8-точечный Resize на Pointer Events с магнитной привязкой (`7px`) и кобальтовыми направляющими + Drag & Drop слайдов в левой ленте;
  - движок типографики (`typography.ts` — запрет висячих одиночных букв и предлогов) и движок контроля переполнения (`overflow-engine.ts` — автоподгонка шрифта, смена макета, перенос на новый слайд).
- **Проверенные команды (Шаг 3):** `npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd run build` (0 ошибок/предупреждений).
- **Следующий шаг:** **Шаг 4** — Умные макеты (10+ шаблонов + reflow), интерактивные чарты с редактором табличных данных, редактируемые таблицы, блок-схемы, загрузка изображений и доработка Present Mode (ожидает подтверждения пользователя).

---

## Карта ключевых файлов (Шаги 1–3)
- Конфигурация: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `.env.example`, `public/fonts/*.ttf`
- Движки вёрстки и типографики: `src/lib/layout/typography.ts`, `src/lib/layout/overflow-engine.ts`, `src/lib/layout/layout-catalog.ts`
- Хранилище и настройки: `src/lib/db/forma-db.ts`, `src/lib/storage/ui-prefs.ts`, `src/components/providers/workspace-hydrator.tsx`, `src/store/workspace-store.ts`
- Главный экран: `src/app/page.tsx`, `src/components/home/home-header.tsx`, `src/components/home/creator-panel.tsx`, `src/components/home/project-grid.tsx`, `src/components/home/history-panel.tsx`
- Редактор: `src/app/editor/[id]/page.tsx`, `src/components/editor/editor-workspace.tsx`, `src/components/editor/slide-renderer.tsx`, `src/components/editor/top-toolbar.tsx`, `src/components/editor/slide-rail.tsx`, `src/components/editor/floating-text-toolbar.tsx`, `src/components/editor/floating-element-toolbar.tsx`, `src/components/editor/inspector-panel.tsx`, `src/components/editor/ai-diff-preview-modal.tsx`, `src/components/editor/version-preview-modal.tsx`, `src/components/editor/present-overlay.tsx`

---

## Принятые ключевые решения
1. **Прямое редактирование + Drag & Drop:** Клик без смещения (`< 4px`) по текстовому блоку сразу открывает `contentEditable` на холсте; зажатие `>= 4px` или ручка «Переместить» двигает блок по сетке `1280×720` с учётом текущего `scale` холста.
2. **Типографика:** При отображении и расчёте переноса используется `formatTypography` (`\u00A0` после коротких предлогов/союзов и перед последним коротким словом), а при сохранении после `contentEditable` неразрывные пробелы очищаются обратно в обычные.
3. **Контроль переполнения:** Потеря места вычисляется на клиенте через скрытый DOM-измеритель (`measureTextHeightDom`) с точными метриками шрифта, предлагая уменьшение шрифта, более просторный макет или перенос остатка на новый слайд с одним шагом Undo.
4. **Окружение Windows:** Для npm/npx в PowerShell используются `npm.cmd` и `npx.cmd`.

---

## Чекпоинт по шагам
- [x] **Этап 0:** Документация планирования (`DESIGN.md`, `PRD.md`, `SPEC.md`, `TASKS.md`, `PROGRESS.md`)
- [x] **Шаг 1:** Визуальный фундамент, дизайн-система и прототипы экранов (UI-First) + push на GitHub
- [x] **Шаг 2:** Локальное хранилище (IndexedDB), управление проектами и история версий
- [x] **Шаг 3:** Визуальный редактор холста, Drag & Drop, переполнение и типографика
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
- `4622259` — feat(step-2): add IndexedDB persistence with Dexie, project history, version preview and Undo/Redo stack
- *(Шаг 3 будет записан после коммита)*
