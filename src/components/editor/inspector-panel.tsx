"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import {
  Check,
  ClockCounterClockwise,
  Eye,
  Layout,
  MagicWand,
  Palette,
  Plus,
  SlidersHorizontal,
  Trash,
  X,
} from "@phosphor-icons/react";
import {
  ModelPreference,
  ProjectVersion,
  Slide,
  SlideLayoutId,
  ThemeDefinition,
} from "@/types/presentation";
import { LAYOUT_CATALOG } from "@/lib/layout/layout-catalog";
import { cn, formatRelativeTime } from "@/lib/utils";

type InspectorTab = "layout" | "theme" | "ai" | "versions";
export type AiScope = "block" | "slide" | "deck";

interface InspectorPanelProps {
  open: boolean;
  onClose: () => void;
  activeSlide: Slide;
  hasSelectedElement: boolean;
  currentThemeId: string;
  themes: ThemeDefinition[];
  versions: ProjectVersion[];
  modelPreference: ModelPreference;
  onSelectLayout: (layoutId: SlideLayoutId) => void;
  onSelectTheme: (themeId: string) => void;
  onCreateCustomTheme: (prompt: string) => void;
  onOpenThemeStudio: (initialPrompt: string) => void;
  onDeleteCustomTheme: (themeId: string) => void;
  onPreviewAiEdit: (scope: AiScope, instruction: string) => void;
  onSaveManualVersion: (label: string) => void;
  onPreviewVersion: (version: ProjectVersion) => void;
  onRestoreVersion: (versionId: string) => void;
  onDeleteVersion: (versionId: string) => void;
}

const AI_PRESETS = [
  "Сократить текст на 30%",
  "Перевести слайды на английский",
  "Превратить тезисы в график",
  "Добавить итоговый слайд с выводами",
];

function LayoutGlyph({ id }: { id: SlideLayoutId }) {
  switch (id) {
    case "title":
      return (
        <div className="flex h-full flex-col items-center justify-center gap-1 px-2">
          <div className="h-1.5 w-8 rounded-[1px] bg-current opacity-80" />
          <div className="h-1 w-6 rounded-[1px] bg-current opacity-40" />
        </div>
      );
    case "section":
      return (
        <div className="flex h-full flex-col justify-center gap-1 px-2">
          <div className="h-0.5 w-4 bg-[var(--accent-primary)]" />
          <div className="h-1.5 w-9 rounded-[1px] bg-current opacity-80" />
          <div className="h-1 w-6 rounded-[1px] bg-current opacity-35" />
        </div>
      );
    case "text_media_left":
      return (
        <div className="flex h-full flex-col gap-1 p-1.5">
          <div className="h-1 w-7 rounded-[1px] bg-current opacity-70" />
          <div className="grid flex-1 grid-cols-12 gap-1">
            <div className="col-span-7 rounded-[1px] bg-[var(--accent-primary)] opacity-35" />
            <div className="col-span-5 rounded-[1px] bg-current opacity-25" />
          </div>
        </div>
      );
    case "two_columns":
      return (
        <div className="flex h-full flex-col gap-1 p-1.5">
          <div className="h-1 w-7 rounded-[1px] bg-current opacity-70" />
          <div className="grid flex-1 grid-cols-2 gap-1">
            <div className="rounded-[1px] bg-current opacity-25" />
            <div className="rounded-[1px] bg-current opacity-25" />
          </div>
        </div>
      );
    case "three_columns":
      return (
        <div className="flex h-full flex-col gap-1 p-1.5">
          <div className="h-1 w-7 rounded-[1px] bg-current opacity-70" />
          <div className="grid flex-1 grid-cols-3 gap-0.5">
            <div className="rounded-[1px] bg-current opacity-25" />
            <div className="rounded-[1px] bg-current opacity-25" />
            <div className="rounded-[1px] bg-current opacity-25" />
          </div>
        </div>
      );
    case "big_number":
      return (
        <div className="flex h-full flex-col gap-1 p-1.5">
          <div className="h-1 w-6 rounded-[1px] bg-current opacity-60" />
          <div className="grid flex-1 grid-cols-3 items-center gap-1">
            <div className="h-2.5 rounded-[1px] bg-[var(--accent-primary)] opacity-80" />
            <div className="h-2.5 rounded-[1px] bg-[var(--accent-primary)] opacity-80" />
            <div className="h-2.5 rounded-[1px] bg-[var(--accent-primary)] opacity-80" />
          </div>
        </div>
      );
    case "comparison":
      return (
        <div className="flex h-full flex-col gap-1 p-1.5">
          <div className="h-1 w-7 rounded-[1px] bg-current opacity-70" />
          <div className="grid flex-1 grid-cols-2 gap-1">
            <div className="rounded-[1px] border border-current/30 bg-current/10" />
            <div className="rounded-[1px] border border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/20" />
          </div>
        </div>
      );
    case "quote":
      return (
        <div className="flex h-full flex-col items-center justify-center gap-1 px-3">
          <div className="h-2 w-10 rounded-[1px] bg-current opacity-65" />
          <div className="h-1 w-5 rounded-[1px] bg-[var(--accent-primary)] opacity-80" />
        </div>
      );
    case "timeline":
      return (
        <div className="flex h-full flex-col gap-1 p-1.5">
          <div className="h-1 w-6 rounded-[1px] bg-current opacity-70" />
          <div className="flex flex-1 items-center gap-1">
            <div className="h-3 flex-1 rounded-[1px] bg-[var(--accent-primary)] opacity-35" />
            <div className="h-3 flex-1 rounded-[1px] bg-[var(--accent-primary)] opacity-55" />
            <div className="h-3 flex-1 rounded-[1px] bg-[var(--accent-primary)] opacity-80" />
          </div>
        </div>
      );
    case "chart_focus":
      return (
        <div className="flex h-full flex-col gap-1 p-1.5">
          <div className="h-1 w-7 rounded-[1px] bg-current opacity-70" />
          <div className="flex-1 rounded-[1px] bg-[var(--accent-primary)] opacity-35" />
        </div>
      );
    case "metrics_and_chart":
      return (
        <div className="flex h-full flex-col gap-1 p-1.5">
          <div className="h-1 w-7 rounded-[1px] bg-current opacity-70" />
          <div className="grid flex-1 grid-cols-12 gap-1">
            <div className="col-span-4 flex flex-col gap-0.5">
              <div className="h-2 rounded-[1px] bg-[var(--accent-primary)] opacity-80" />
              <div className="flex-1 rounded-[1px] bg-current opacity-20" />
            </div>
            <div className="col-span-8 rounded-[1px] bg-[var(--accent-primary)] opacity-35" />
          </div>
        </div>
      );
    default:
      return (
        <div className="flex h-full flex-col gap-1 p-1.5">
          <div className="h-1 w-7 rounded-[1px] bg-current opacity-70" />
          <div className="grid flex-1 grid-cols-12 gap-1">
            <div className="col-span-5 rounded-[1px] bg-current opacity-25" />
            <div className="col-span-7 rounded-[1px] bg-[var(--accent-primary)] opacity-35" />
          </div>
        </div>
      );
  }
}

export function InspectorPanel({
  open,
  onClose,
  activeSlide,
  hasSelectedElement,
  currentThemeId,
  themes,
  versions,
  modelPreference,
  onSelectLayout,
  onSelectTheme,
  onCreateCustomTheme,
  onOpenThemeStudio,
  onDeleteCustomTheme,
  onPreviewAiEdit,
  onSaveManualVersion,
  onPreviewVersion,
  onRestoreVersion,
  onDeleteVersion,
}: InspectorPanelProps) {
  const [tab, setTab] = useState<InspectorTab>("layout");
  const [themePrompt, setThemePrompt] = useState("");
  const [aiScope, setAiScope] = useState<AiScope>("slide");
  const [aiPrompt, setAiPrompt] = useState("");
  const [versionLabel, setVersionLabel] = useState("");

  const effectiveScope: AiScope =
    aiScope === "block" && !hasSelectedElement ? "slide" : aiScope;

  const content = (
    <div className="flex h-full flex-col bg-surface">
      {/* Header tabs */}
      <div className="flex items-center justify-between border-b border-hairline px-2 py-2">
        <div role="tablist" aria-label="Инспектор" className="grid flex-1 grid-cols-4 gap-0.5">
          {[
            { id: "layout" as const, label: "Макет", icon: Layout },
            { id: "theme" as const, label: "Стиль", icon: Palette },
            { id: "ai" as const, label: "AI", icon: MagicWand },
            { id: "versions" as const, label: "Версии", icon: ClockCounterClockwise },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-0.5 rounded-[5px] py-1.5 text-[11px] font-medium transition-colors cursor-pointer",
                  active ? "text-ink" : "text-muted hover:text-ink"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="inspector-tab-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-[5px] border border-hairline bg-chrome"
                  />
                )}
                <Icon size={15} weight="regular" className="relative z-10" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть инспектор"
          className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-muted hover:bg-recess hover:text-ink xl:hidden cursor-pointer"
        >
          <X size={15} />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {tab === "layout" && (
          <div>
            <h3 className="text-xs font-semibold text-ink">Галерея композиций</h3>
            <p className="mt-1 text-[11px] text-muted">
              Смена макета перестраивает текущие блоки без потери текста.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {LAYOUT_CATALOG.map((preset) => {
                const active = activeSlide.layoutId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectLayout(preset.id)}
                    className={cn(
                      "flex flex-col rounded-[6px] border p-2 text-left transition-colors cursor-pointer",
                      active
                        ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]"
                        : "border-hairline bg-chrome hover:border-ink/30"
                    )}
                  >
                    <div className="mb-1.5 h-10 w-full rounded-[4px] border border-hairline bg-surface text-ink">
                      <LayoutGlyph id={preset.id} />
                    </div>
                    <span className="text-[11px] font-semibold text-ink">{preset.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {tab === "theme" && (
          <div className="space-y-4">
            {themes.some((t) => !t.isBuiltin) && (
              <div>
                <h3 className="text-xs font-semibold text-ink">Ваши стили</h3>
                <div className="mt-2 space-y-2">
                  {themes
                    .filter((t) => !t.isBuiltin)
                    .map((t) => {
                      const active = currentThemeId === t.id;
                      return (
                        <div
                          key={t.id}
                          className={cn(
                            "flex items-center justify-between gap-2 rounded-[6px] border p-2.5 transition-colors",
                            active
                              ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]"
                              : "border-hairline bg-chrome"
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => onSelectTheme(t.id)}
                            className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                          >
                            <div
                              className="relative flex h-9 w-11 shrink-0 items-center justify-center overflow-hidden border"
                              style={{
                                backgroundColor: t.palette.background,
                                borderColor: t.palette.border,
                                borderRadius: Math.min(8, t.geometry.cardRadius),
                                color: t.palette.textPrimary,
                              }}
                            >
                              {t.geometry.accentBarPosition === "top" && (
                                <span
                                  className="absolute top-0 right-0 left-0 h-[3px]"
                                  style={{ backgroundColor: t.palette.accent }}
                                />
                              )}
                              {t.geometry.accentBarPosition === "left" && (
                                <span
                                  className="absolute top-0 bottom-0 left-0 w-[3px]"
                                  style={{ backgroundColor: t.palette.accent }}
                                />
                              )}
                              <span
                                className="text-xs font-bold"
                                style={{ fontFamily: t.typography.displayFontVar }}
                              >
                                Аа
                              </span>
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate text-xs font-semibold text-ink">
                                  {t.name}
                                </span>
                                <span className="rounded-[3px] border border-hairline bg-surface px-1 py-0 font-mono text-[9px] font-medium text-muted">
                                  AA
                                </span>
                              </div>
                              <div className="truncate text-[11px] text-muted">
                                {t.typography.displayFontName} + {t.typography.bodyFontName}
                              </div>
                            </div>
                          </button>
                          <div className="flex items-center gap-1">
                            {active && (
                              <Check
                                size={14}
                                weight="bold"
                                className="text-[var(--accent-primary)]"
                              />
                            )}
                            <button
                              type="button"
                              title="Удалить пользовательский стиль"
                              aria-label="Удалить стиль"
                              onClick={() => onDeleteCustomTheme(t.id)}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] text-muted hover:bg-surface hover:text-[var(--status-danger)] cursor-pointer"
                            >
                              <Trash size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            <div>
              <h3 className="text-xs font-semibold text-ink">
                Встроенные стили ({themes.filter((t) => t.isBuiltin).length})
              </h3>
              <p className="mt-1 text-[11px] text-muted">
                Перестройка шрифтовых пар, декоративных рамок, таблиц и палитры.
              </p>

              <div className="mt-3 space-y-2">
                {themes
                  .filter((t) => t.isBuiltin)
                  .map((t) => {
                    const active = currentThemeId === t.id;
                    return (
                      <div
                        key={t.id}
                        className={cn(
                          "flex items-center justify-between gap-2 rounded-[6px] border p-2.5 transition-colors",
                          active
                            ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]"
                            : "border-hairline bg-chrome"
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectTheme(t.id)}
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                        >
                          <div
                            className="relative flex h-9 w-11 shrink-0 items-center justify-center overflow-hidden border"
                            style={{
                              backgroundColor: t.palette.background,
                              borderColor: t.palette.border,
                              borderRadius: Math.min(8, t.geometry.cardRadius),
                              color: t.palette.textPrimary,
                            }}
                          >
                            {t.geometry.accentBarPosition === "top" && (
                              <span
                                className="absolute top-0 right-0 left-0 h-[3px]"
                                style={{ backgroundColor: t.palette.accent }}
                              />
                            )}
                            {t.geometry.accentBarPosition === "left" && (
                              <span
                                className="absolute top-0 bottom-0 left-0 w-[3px]"
                                style={{ backgroundColor: t.palette.accent }}
                              />
                            )}
                            <span
                              className="text-xs font-bold"
                              style={{ fontFamily: t.typography.displayFontVar }}
                            >
                              Аа
                            </span>
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold text-ink">{t.name}</div>
                            <div className="truncate text-[11px] text-muted">
                              {t.typography.displayFontName} + {t.typography.bodyFontName}
                            </div>
                          </div>
                        </button>
                        <div className="flex items-center gap-1">
                          {active && (
                            <Check size={14} weight="bold" className="text-[var(--accent-primary)]" />
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            <div className="border-t border-hairline pt-4">
              <label htmlFor="custom-theme-prompt" className="block text-xs font-semibold text-ink">
                Создать свой стиль по промпту
              </label>
              <textarea
                id="custom-theme-prompt"
                rows={3}
                value={themePrompt}
                onChange={(e) => setThemePrompt(e.target.value)}
                placeholder="Например: Тёплая журнальная палитра, кремовая бумага, терракотовые акценты"
                className="mt-2 w-full resize-none rounded-[6px] border border-hairline bg-recess p-2.5 text-xs text-ink placeholder:text-muted focus:border-[var(--accent-primary)] focus:bg-surface focus:outline-none"
              />
              <div className="mt-2 flex flex-col gap-1.5">
                <button
                  type="button"
                  disabled={!themePrompt.trim()}
                  onClick={() => {
                    onCreateCustomTheme(themePrompt);
                    setThemePrompt("");
                  }}
                  className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[6px] border border-hairline bg-chrome text-xs font-medium text-ink transition-colors hover:bg-recess disabled:opacity-45 cursor-pointer"
                >
                  <Plus size={14} weight="bold" />
                  <span>Создать и применить</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenThemeStudio(themePrompt)}
                  className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[6px] text-xs font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] cursor-pointer"
                >
                  <SlidersHorizontal size={13} />
                  <span>Настроить в студии с превью</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === "ai" && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-ink">AI-редактор</h3>
                <span className="text-[11px] font-medium text-muted">
                  {modelPreference === "gemini"
                    ? "Gemini"
                    : modelPreference === "groq"
                      ? "Groq GPT"
                      : effectiveScope === "deck"
                        ? "Авто: Gemini"
                        : "Авто: Groq"}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-muted">
                Перед применением правок откроется сравнение «До и После».
              </p>

              <div className="mt-3 grid grid-cols-3 gap-1 rounded-[6px] border border-hairline bg-recess p-0.5">
                {[
                  { id: "block" as const, label: "Блок", disabled: !hasSelectedElement },
                  { id: "slide" as const, label: "Слайд", disabled: false },
                  { id: "deck" as const, label: "Вся презентация", disabled: false },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => setAiScope(opt.id)}
                    className={cn(
                      "rounded-[4px] py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap",
                      effectiveScope === opt.id
                        ? "bg-surface text-ink shadow-xs"
                        : "text-muted hover:text-ink",
                      opt.disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="ai-edit-prompt" className="block text-xs font-medium text-muted">
                Что изменить?
              </label>
              <textarea
                id="ai-edit-prompt"
                rows={3}
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Например: сократи этот абзац или переведи слайды на английский..."
                className="mt-1.5 w-full resize-none rounded-[6px] border border-hairline bg-recess p-2.5 text-xs text-ink placeholder:text-muted focus:border-[var(--accent-primary)] focus:bg-surface focus:outline-none"
              />
              <button
                type="button"
                disabled={!aiPrompt.trim()}
                onClick={() => onPreviewAiEdit(effectiveScope, aiPrompt)}
                className="mt-2 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[6px] bg-[var(--accent-primary)] text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-45 cursor-pointer"
              >
                <MagicWand size={14} weight="bold" />
                <span>Предпросмотр изменений</span>
              </button>
            </div>

            <div className="border-t border-hairline pt-3">
              <span className="block text-[11px] font-medium text-muted">Быстрые команды</span>
              <div className="mt-2 flex flex-col gap-1.5">
                {AI_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAiPrompt(preset)}
                    className="rounded-[6px] border border-hairline bg-chrome px-2.5 py-2 text-left text-xs text-ink transition-colors hover:bg-recess cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "versions" && (
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-semibold text-ink">История версий</h3>
              <p className="mt-1 text-[11px] text-muted">
                Создавайте контрольные точки или восстанавливайте прошлые состояния.
              </p>

              <div className="mt-3 flex gap-1.5">
                <input
                  type="text"
                  value={versionLabel}
                  onChange={(e) => setVersionLabel(e.target.value)}
                  placeholder="Название снимка..."
                  className="h-8 flex-1 rounded-[6px] border border-hairline bg-recess px-2.5 text-xs text-ink placeholder:text-muted focus:border-[var(--accent-primary)] focus:bg-surface focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    onSaveManualVersion(versionLabel || "Ручная точка сохранения");
                    setVersionLabel("");
                  }}
                  className="h-8 rounded-[6px] border border-hairline bg-chrome px-2.5 text-xs font-medium text-ink hover:bg-recess whitespace-nowrap cursor-pointer"
                >
                  Сохранить
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {versions.length === 0 ? (
                <div className="rounded-[6px] border border-dashed border-hairline p-4 text-center text-xs text-muted">
                  Для этого проекта пока нет снимков версий.
                </div>
              ) : (
                versions.map((ver) => (
                  <div
                    key={ver.id}
                    className="rounded-[6px] border border-hairline bg-chrome p-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-medium text-ink">{ver.label}</div>
                      <button
                        type="button"
                        title="Удалить снимок"
                        aria-label="Удалить снимок"
                        onClick={() => onDeleteVersion(ver.id)}
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] text-muted hover:bg-surface hover:text-[var(--status-danger)] cursor-pointer"
                      >
                        <Trash size={12} />
                      </button>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted">
                      <span className="flex items-center gap-2.5">
                        <span>
                          <span className="font-mono">{ver.slidesCount}</span> сл.
                        </span>
                        <span>{formatRelativeTime(ver.createdAt)}</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onPreviewVersion(ver)}
                          className="inline-flex items-center gap-1 font-medium text-ink hover:text-[var(--accent-primary)] cursor-pointer"
                        >
                          <Eye size={12} />
                          <span>Просмотр</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRestoreVersion(ver.id)}
                          className="font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                        >
                          Восстановить
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop docked right panel */}
      <aside
        aria-label="Панель свойств"
        className="hidden h-full w-[320px] shrink-0 border-l border-hairline bg-surface xl:block"
      >
        {content}
      </aside>

      {/* Tablet / Mobile overlay drawer / bottom sheet */}
      {open && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40 xl:hidden" onClick={onClose}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-auto h-[78dvh] w-full overflow-hidden rounded-t-[12px] border-t border-hairline bg-surface md:mt-0 md:h-full md:w-[340px] md:rounded-t-none md:border-t-0 md:border-l"
          >
            {content}
          </div>
        </div>
      )}
    </>
  );
}
