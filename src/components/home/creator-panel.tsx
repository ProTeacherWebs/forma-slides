"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import {
  Article,
  FileArrowUp,
  PresentationChart,
  Check,
  ArrowRight,
  SlidersHorizontal,
} from "@phosphor-icons/react";
import { ThemeDefinition } from "@/types/presentation";
import { cn } from "@/lib/utils";

type SourceTab = "topic" | "text" | "file";
type MaterialMode = "rework" | "preserve";

interface CreatorPanelProps {
  themes: ThemeDefinition[];
  onGenerate: (params: {
    title: string;
    slideCount: number;
    themeId: string;
    sourceLabel?: string;
  }) => void;
}

export function CreatorPanel({ themes, onGenerate }: CreatorPanelProps) {
  const [tab, setTab] = useState<SourceTab>("topic");
  const [topic, setTopic] = useState("");
  const [sourceText, setSourceText] = useState("");
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [materialMode, setMaterialMode] = useState<MaterialMode>("rework");
  const [preservePptxLayout, setPreservePptxLayout] = useState(true);
  const [slideCount, setSlideCount] = useState(8);
  const [selectedThemeId, setSelectedThemeId] = useState(themes[0]?.id || "swiss-editorial");
  const [isCreating, setIsCreating] = useState(false);

  const canSubmit =
    tab === "topic"
      ? topic.trim().length > 0
      : tab === "text"
        ? sourceText.trim().length > 0
        : Boolean(selectedFileName);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || isCreating) return;
    setIsCreating(true);

    const derivedTitle =
      tab === "topic"
        ? topic.trim()
        : tab === "file" && selectedFileName
          ? selectedFileName.replace(/\.(docx|pdf|pptx)$/i, "")
          : sourceText.trim().split(/\r?\n/)[0].slice(0, 60) || "Презентация из материала";

    const sourceLabel =
      tab === "file"
        ? selectedFileName || "документ"
        : tab === "text"
          ? materialMode === "preserve"
            ? "текст без перефразирования"
            : "структурированный текст"
          : undefined;

    setTimeout(() => {
      onGenerate({
        title: derivedTitle,
        slideCount,
        themeId: selectedThemeId,
        sourceLabel,
      });
    }, 260);
  };

  return (
    <section
      aria-labelledby="creator-heading"
      className="rounded-[10px] border border-hairline bg-surface p-5 sm:p-7"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl">
          <h1
            id="creator-heading"
            className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
          >
            Создайте презентацию из темы или готового документа
          </h1>
          <p className="mt-2 text-sm text-muted">
            Выберите объём от 3 до 30 слайдов, стиль оформления и источник. Все слайды
            редактируются напрямую и экспортируются в векторный PDF и PPTX.
          </p>
        </div>

        {/* Source tabs */}
        <div
          role="tablist"
          aria-label="Способ создания"
          className="inline-flex w-full overflow-x-auto rounded-[6px] border border-hairline bg-recess p-1 sm:w-auto"
        >
          {[
            { id: "topic" as const, label: "По теме", icon: PresentationChart },
            { id: "text" as const, label: "Из текста", icon: Article },
            { id: "file" as const, label: "DOCX / PDF / PPTX", icon: FileArrowUp },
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
                  "relative inline-flex flex-1 items-center justify-center gap-1.5 rounded-[4px] px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap sm:flex-initial cursor-pointer",
                  active ? "text-ink" : "text-muted hover:text-ink"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="creator-tab-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-[4px] bg-surface border border-hairline"
                  />
                )}
                <Icon size={15} weight="regular" className="relative z-10 shrink-0" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left column: Input */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {tab === "topic" && (
            <div>
              <label htmlFor="topic-input" className="block text-xs font-medium text-muted">
                Тема или сценарий презентации
              </label>
              <textarea
                id="topic-input"
                rows={4}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Например: Стратегия выхода B2B-сервиса на рынок логистики в 2027 году, целевые сегменты и финансовый план"
                className="mt-2 w-full resize-none rounded-[6px] border border-hairline bg-recess px-3.5 py-3 text-sm text-ink placeholder:text-muted focus:border-[var(--accent-primary)] focus:bg-surface focus:outline-none"
              />
            </div>
          )}

          {tab === "text" && (
            <div>
              <label htmlFor="source-text" className="block text-xs font-medium text-muted">
                Исходный текст или заметки
              </label>
              <textarea
                id="source-text"
                rows={5}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder="Вставьте статью, тезисы выступления или структуру отчёта..."
                className="mt-2 w-full resize-y rounded-[6px] border border-hairline bg-recess px-3.5 py-3 text-sm text-ink placeholder:text-muted focus:border-[var(--accent-primary)] focus:bg-surface focus:outline-none"
              />
            </div>
          )}

          {tab === "file" && (
            <div>
              <span className="block text-xs font-medium text-muted">
                Импорт файла (.docx, .pdf, .pptx)
              </span>
              <label className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-[6px] border border-dashed border-hairline bg-recess px-4 py-7 text-center transition-colors hover:border-[var(--accent-primary)] hover:bg-surface">
                <FileArrowUp size={28} weight="duotone" className="text-muted" />
                <span className="mt-2 text-sm font-medium text-ink">
                  {selectedFileName || "Выберите файл с компьютера или перетащите сюда"}
                </span>
                <span className="mt-1 text-xs text-muted">
                  Поддерживаются DOCX, PDF и PPTX (с сохранением исходной вёрстки)
                </span>
                <input
                  type="file"
                  accept=".docx,.pdf,.pptx"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setSelectedFileName(file.name);
                  }}
                />
              </label>
            </div>
          )}

          {(tab === "text" || tab === "file") && (
            <div className="flex flex-col gap-2.5 rounded-[6px] border border-hairline bg-recess p-3.5">
              <div className="flex items-center gap-2 text-xs font-medium text-ink">
                <SlidersHorizontal size={14} weight="regular" />
                <span>Режим обработки материала</span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[
                  {
                    id: "rework" as const,
                    title: "Переработать с AI",
                    desc: "Сжать в тезисы, выделить цифры и диаграммы",
                  },
                  {
                    id: "preserve" as const,
                    title: "Сохранить формулировки",
                    desc: "Распределить авторский текст без переписывания",
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMaterialMode(opt.id)}
                    className={cn(
                      "rounded-[6px] border p-2.5 text-left transition-colors cursor-pointer",
                      materialMode === opt.id
                        ? "border-[var(--accent-primary)] bg-surface"
                        : "border-hairline bg-surface/60 hover:bg-surface"
                    )}
                  >
                    <div className="text-xs font-semibold text-ink">{opt.title}</div>
                    <div className="mt-0.5 text-[11px] text-muted">{opt.desc}</div>
                  </button>
                ))}
              </div>

              {tab === "file" && (
                <label className="mt-1 inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preservePptxLayout}
                    onChange={(e) => setPreservePptxLayout(e.target.checked)}
                    className="h-4 w-4 rounded border-hairline accent-[var(--accent-primary)]"
                  />
                  <span>Для PPTX: сохранить исходный дизайн и координаты элементов</span>
                </label>
              )}
            </div>
          )}
        </div>

        {/* Right column: Slide count + Theme picker + Action */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-[8px] border border-hairline bg-recess/60 p-4">
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="slide-count-range" className="text-xs font-medium text-muted">
                Количество слайдов
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={3}
                  max={30}
                  value={slideCount}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (!Number.isNaN(n)) {
                      setSlideCount(Math.min(30, Math.max(3, n)));
                    }
                  }}
                  aria-label="Точное число слайдов"
                  className="w-14 rounded-[4px] border border-hairline bg-surface px-2 py-0.5 text-center font-mono text-xs font-medium text-ink focus:border-[var(--accent-primary)] focus:outline-none"
                />
                <span className="text-xs text-muted">шт.</span>
              </div>
            </div>
            <input
              id="slide-count-range"
              type="range"
              min={3}
              max={30}
              value={slideCount}
              onChange={(e) => setSlideCount(Number(e.target.value))}
              className="forma-slider mt-3 w-full"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-muted">
              <span>3</span>
              <span>10</span>
              <span>20</span>
              <span>30</span>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-muted">Стиль оформления</span>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {themes.slice(0, 6).map((t) => {
                const active = selectedThemeId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedThemeId(t.id)}
                    className={cn(
                      "flex items-center justify-between rounded-[6px] border px-2.5 py-2 text-left transition-colors cursor-pointer",
                      active
                        ? "border-[var(--accent-primary)] bg-surface"
                        : "border-hairline bg-surface/70 hover:bg-surface"
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border"
                        style={{
                          backgroundColor: t.palette.background,
                          borderColor: t.palette.border,
                        }}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: t.palette.accent }}
                        />
                      </span>
                      <span className="truncate text-xs font-medium text-ink">{t.name}</span>
                    </div>
                    {active && (
                      <Check size={14} weight="bold" className="shrink-0 text-[var(--accent-primary)]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <motion.button
            type="submit"
            whileTap={{ scale: 0.98 }}
            disabled={!canSubmit || isCreating}
            className={cn(
              "inline-flex h-11 w-full items-center justify-center gap-2 rounded-[6px] px-4 text-sm font-medium text-white transition-colors whitespace-nowrap",
              canSubmit && !isCreating
                ? "bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] cursor-pointer"
                : "bg-[var(--accent-primary)]/45 cursor-not-allowed"
            )}
          >
            <span>{isCreating ? "Подготовка презентации..." : "Сгенерировать презентацию"}</span>
            <ArrowRight size={16} weight="bold" />
          </motion.button>
        </div>
      </form>
    </section>
  );
}
