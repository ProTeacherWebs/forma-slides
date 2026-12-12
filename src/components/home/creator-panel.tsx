"use client";

import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Article,
  FileArrowUp,
  PresentationChart,
  Check,
  SlidersHorizontal,
} from "@phosphor-icons/react";
import { Slide, ThemeDefinition } from "@/types/presentation";
import { ScaledSlidePreview } from "@/components/editor/slide-renderer";
import { cn } from "@/lib/utils";

type SourceTab = "topic" | "text" | "file";
type MaterialMode = "rework" | "preserve";

interface CreatorPanelProps {
  themes: ThemeDefinition[];
  onGenerate: (params: {
    mode: SourceTab;
    title: string;
    topic: string;
    slideCount: number;
    themeId: string;
    sourceText?: string;
    materialMode?: MaterialMode;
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

  const selectedTheme = useMemo(
    () => themes.find((t) => t.id === selectedThemeId) || themes[0],
    [themes, selectedThemeId]
  );

  const derivedTitle = useMemo(() => {
    if (tab === "topic") {
      return topic.trim() || "Стратегия развития продукта в 2027 году";
    }
    if (tab === "file" && selectedFileName) {
      return selectedFileName.replace(/\.(docx|pdf|pptx)$/i, "");
    }
    if (tab === "text" && sourceText.trim()) {
      return sourceText.trim().split(/\r?\n/)[0].slice(0, 64);
    }
    return "Презентация из вашего материала";
  }, [tab, topic, selectedFileName, sourceText]);

  const previewSlide: Slide = useMemo(
    () => ({
      id: "hero-preview",
      index: 0,
      layoutId: "title",
      elements: [
        {
          id: "preview-accent-bar",
          type: "shape",
          shapeKind: "rect",
          x: 110,
          y: 165,
          width: 64,
          height: 5,
          zIndex: 2,
          fillColor: selectedTheme.palette.accent,
        },
        {
          id: "preview-title",
          type: "text",
          role: "title",
          content: derivedTitle,
          x: 110,
          y: 200,
          width: 1060,
          height: 190,
          zIndex: 2,
          style: {
            fontFamily: selectedTheme.typography.displayFontVar,
            fontSize: derivedTitle.length > 48 ? 46 : 56,
            fontWeight: 700,
            fontStyle: "normal",
            textDecoration: "none",
            color: selectedTheme.palette.textPrimary,
            textAlign: "left",
            lineHeight: 1.12,
          },
        },
        {
          id: "preview-sub",
          type: "text",
          role: "subtitle",
          content: `${slideCount} слайдов, оформление ${selectedTheme.name}`,
          x: 110,
          y: 420,
          width: 960,
          height: 70,
          zIndex: 2,
          style: {
            fontFamily: selectedTheme.typography.bodyFontVar,
            fontSize: 24,
            fontWeight: 400,
            fontStyle: "normal",
            textDecoration: "none",
            color: selectedTheme.palette.textSecondary,
            textAlign: "left",
            lineHeight: 1.45,
          },
        },
      ],
    }),
    [derivedTitle, slideCount, selectedTheme]
  );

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

    const sourceLabel =
      tab === "file"
        ? selectedFileName || "документ"
        : tab === "text"
          ? materialMode === "preserve"
            ? "текст без перефразирования"
            : "структурированный текст"
          : undefined;

    const effectiveTopic =
      tab === "topic"
        ? topic.trim()
        : tab === "text"
          ? derivedTitle
          : selectedFileName || derivedTitle;

    setTimeout(() => {
      onGenerate({
        mode: tab,
        title: derivedTitle,
        topic: effectiveTopic,
        slideCount,
        themeId: selectedThemeId,
        sourceText: tab === "text" ? sourceText.trim() : undefined,
        materialMode: tab === "topic" ? undefined : materialMode,
        sourceLabel,
      });
    }, 180);
  };

  return (
    <section
      aria-labelledby="creator-heading"
      className="rounded-[10px] border border-hairline bg-surface p-5 sm:p-8"
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Editorial brief + form */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 flex flex-col gap-5">
          <div>
            <h1
              id="creator-heading"
              className="max-w-[20ch] text-[30px] font-semibold leading-[1.08] tracking-[-0.025em] text-ink sm:text-[38px]"
            >
              Презентация из темы или готового документа
            </h1>
            <p className="mt-3 max-w-[54ch] text-sm leading-relaxed text-muted">
              Задайте объём от 3 до 30 слайдов и выберите оформление. Каждый слайд редактируется
              напрямую и выгружается в векторный PDF или редактируемый PowerPoint.
            </p>
          </div>

          {/* Source tabs */}
          <div
            role="tablist"
            aria-label="Способ создания"
            className="inline-flex w-full overflow-x-auto rounded-[6px] border border-hairline bg-recess p-1 sm:w-fit"
          >
            {[
              { id: "topic" as const, label: "По теме", icon: PresentationChart },
              { id: "text" as const, label: "Из текста", icon: Article },
              { id: "file" as const, label: "Документ", icon: FileArrowUp },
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
                    "relative inline-flex flex-1 items-center justify-center gap-1.5 rounded-[4px] px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap sm:flex-initial cursor-pointer",
                    active ? "text-ink" : "text-muted hover:text-ink"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="creator-tab-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-[4px] border border-hairline bg-surface"
                    />
                  )}
                  <Icon size={15} weight="regular" className="relative z-10 shrink-0" />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </div>

          {tab === "topic" && (
            <div>
              <label htmlFor="topic-input" className="block text-xs font-medium text-muted">
                О чём будет презентация
              </label>
              <textarea
                id="topic-input"
                rows={3}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Например: Стратегия запуска нового логистического сервиса в 2027 году, сегменты клиентов и прогноз выручки"
                className="mt-2 w-full resize-none rounded-[6px] border border-hairline bg-recess px-3.5 py-3 text-sm text-ink placeholder:text-muted focus:border-[var(--accent-primary)] focus:bg-surface focus:outline-none"
              />
            </div>
          )}

          {tab === "text" && (
            <div>
              <label htmlFor="source-text" className="block text-xs font-medium text-muted">
                Исходный текст или тезисы
              </label>
              <textarea
                id="source-text"
                rows={4}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder="Вставьте статью, заметки выступления или разделы отчёта..."
                className="mt-2 w-full resize-y rounded-[6px] border border-hairline bg-recess px-3.5 py-3 text-sm text-ink placeholder:text-muted focus:border-[var(--accent-primary)] focus:bg-surface focus:outline-none"
              />
            </div>
          )}

          {tab === "file" && (
            <div>
              <span className="block text-xs font-medium text-muted">
                Файл DOCX, PDF или PPTX
              </span>
              <label className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-[6px] border border-dashed border-hairline bg-recess px-4 py-6 text-center transition-colors hover:border-[var(--accent-primary)] hover:bg-surface">
                <FileArrowUp size={26} weight="duotone" className="text-muted" />
                <span className="mt-2 text-sm font-medium text-ink">
                  {selectedFileName || "Выберите файл или перетащите его сюда"}
                </span>
                <span className="mt-1 text-xs text-muted">
                  Для презентаций PPTX сохраняются исходные блоки, шрифты и расположение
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
                <span>Обработка исходного материала</span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[
                  {
                    id: "rework" as const,
                    title: "Переработать с AI",
                    desc: "Выделить тезисы, цифры и диаграммы",
                  },
                  {
                    id: "preserve" as const,
                    title: "Сохранить формулировки",
                    desc: "Разбить текст по слайдам без переписывания",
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
                  <span>Для PPTX: перенести исходный дизайн и координаты элементов</span>
                </label>
              )}
            </div>
          )}

          {/* Controls row: Slide count + Themes */}
          <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-5">
              <div className="flex items-center justify-between">
                <label htmlFor="slide-count-range" className="text-xs font-medium text-muted">
                  Объём презентации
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
                    className="w-12 rounded-[4px] border border-hairline bg-recess px-1.5 py-0.5 text-center font-mono text-xs font-medium text-ink focus:border-[var(--accent-primary)] focus:bg-surface focus:outline-none"
                  />
                  <span className="text-xs text-muted">сл.</span>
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
                <span>15</span>
                <span>30</span>
              </div>
            </div>

            <div className="sm:col-span-7 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
              <motion.button
                type="submit"
                whileTap={{ scale: 0.98 }}
                disabled={!canSubmit || isCreating}
                className={cn(
                  "inline-flex h-11 w-full items-center justify-center rounded-[6px] px-5 text-sm font-medium text-white transition-colors whitespace-nowrap sm:w-auto",
                  canSubmit && !isCreating
                    ? "bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] cursor-pointer"
                    : "bg-[var(--accent-primary)]/45 cursor-not-allowed"
                )}
              >
                {isCreating ? "Создаём..." : "Создать презентацию"}
              </motion.button>
            </div>
          </div>
        </form>

        {/* Right: Single bold focal point — live interactive 16:9 slide stage */}
        <div className="lg:col-span-5 flex flex-col gap-3 rounded-[8px] border border-hairline bg-chrome p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-ink">Предпросмотр титульного слайда</span>
            <span className="text-muted">
              {selectedTheme.typography.displayFontName} и {selectedTheme.typography.bodyFontName}
            </span>
          </div>

          <div
            className="overflow-hidden rounded-[6px] border border-hairline bg-surface"
            style={{ boxShadow: "var(--shadow-floating)" }}
          >
            <ScaledSlidePreview slide={previewSlide} theme={selectedTheme} />
          </div>

          <div className="pt-1">
            <span className="block text-xs font-medium text-muted">Стиль оформления</span>
            <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-2">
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
                        : "border-hairline bg-surface/65 hover:bg-surface"
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border"
                        style={{
                          backgroundColor: t.palette.background,
                          borderColor: t.palette.border,
                        }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: t.palette.accent }}
                        />
                      </span>
                      <span className="truncate text-xs font-medium text-ink">{t.name}</span>
                    </div>
                    {active && (
                      <Check
                        size={13}
                        weight="bold"
                        className="shrink-0 text-[var(--accent-primary)]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
