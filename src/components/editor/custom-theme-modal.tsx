"use client";

import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Check,
  CheckCircle,
  Palette,
  SlidersHorizontal,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import {
  ModelPreference,
  Slide,
  ThemeDecorativeMotif,
  ThemeDefinition,
} from "@/types/presentation";
import { BUILTIN_THEMES } from "@/lib/themes/builtin-themes";
import { applyThemeToSlides } from "@/lib/themes/apply-theme";
import {
  auditAndFixThemeContrast,
  auditThemeContrast,
  ThemeContrastReport,
} from "@/lib/themes/contrast-checker";
import {
  FONT_PAIR_PRESETS,
  generateThemeFromPrompt,
  MOTIF_PRESETS,
  THEME_PROMPT_SUGGESTIONS,
} from "@/lib/themes/theme-generator";
import { ScaledSlidePreview } from "@/components/editor/slide-renderer";
import { cn, generateId } from "@/lib/utils";

interface CustomThemeModalProps {
  open: boolean;
  initialPrompt?: string;
  previewSlide: Slide;
  currentTheme: ThemeDefinition;
  modelPreference?: ModelPreference;
  onClose: () => void;
  onSaveAndApply: (theme: ThemeDefinition) => void;
}

export function CustomThemeModal({
  open,
  initialPrompt = "",
  previewSlide,
  currentTheme,
  modelPreference = "auto",
  onClose,
  onSaveAndApply,
}: CustomThemeModalProps) {
  const initialGenerated = useMemo(
    () =>
      generateThemeFromPrompt(
        initialPrompt || "Спокойная редакционная палитра с глубоким синим акцентом"
      ),
    [initialPrompt]
  );

  const [prompt, setPrompt] = useState(initialPrompt);
  const [draft, setDraft] = useState<ThemeDefinition>(initialGenerated.theme);
  const [lastAdjustedFields, setLastAdjustedFields] = useState<string[]>(
    initialGenerated.report.adjustedFields
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [providerBadge, setProviderBadge] = useState<string | null>(null);

  const liveReport: ThemeContrastReport = useMemo(() => {
    const base = auditThemeContrast(draft);
    return {
      ...base,
      adjustedFields: lastAdjustedFields,
    };
  }, [draft, lastAdjustedFields]);

  const previewRenderedSlide = useMemo(() => {
    const res = applyThemeToSlides([previewSlide], currentTheme, draft);
    return res.slides[0] || previewSlide;
  }, [previewSlide, currentTheme, draft]);

  if (!open) return null;

  const activeFontPairId =
    FONT_PAIR_PRESETS.find(
      (fp) =>
        fp.displayFontName === draft.typography.displayFontName &&
        fp.bodyFontName === draft.typography.bodyFontName
    )?.id || FONT_PAIR_PRESETS[0].id;

  const handleSynthesize = async (sourcePrompt: string) => {
    const text = sourcePrompt.trim() || "Журнальная светлая тема с тёмно-синим акцентом";
    setIsGenerating(true);
    try {
      const res = await fetch("/api/ai/theme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text, modelPreference }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          theme: ThemeDefinition;
          report: ThemeContrastReport;
          providerLabel?: string;
        };
        setDraft({ ...data.theme, id: draft.id });
        setLastAdjustedFields(data.report?.adjustedFields || []);
        setProviderBadge(data.providerLabel || null);
        return;
      }
    } catch {
      // Fallback below
    } finally {
      setIsGenerating(false);
    }

    const { theme, report } = generateThemeFromPrompt(text, { id: draft.id });
    setDraft(theme);
    setLastAdjustedFields(report.adjustedFields);
    setProviderBadge("Локальный синтезатор");
  };

  const handleSelectFontPair = (pairId: string) => {
    const fp = FONT_PAIR_PRESETS.find((item) => item.id === pairId);
    if (!fp) return;
    setDraft((prev) => ({
      ...prev,
      typography: {
        ...prev.typography,
        displayFontVar: fp.displayFontVar,
        bodyFontVar: fp.bodyFontVar,
        displayFontName: fp.displayFontName,
        bodyFontName: fp.bodyFontName,
        titleScale: fp.defaultTitleScale,
        titleTracking: fp.defaultTracking,
      },
    }));
  };

  const handleSelectMotif = (motif: ThemeDecorativeMotif) => {
    setDraft((prev) => ({
      ...prev,
      geometry: {
        ...prev.geometry,
        decorativeMotif: motif,
        accentBarPosition:
          motif === "editorial_double_rule"
            ? "none"
            : motif === "studio_frame" || motif === "constructivist_corner"
              ? "left"
              : "top",
        gridStyle:
          motif === "swiss_rules"
            ? "ruled"
            : motif === "studio_frame" || motif === "constructivist_corner"
              ? "boxed"
              : "clean",
        footerStyle:
          motif === "swiss_rules"
            ? "editorial_ruled"
            : motif === "studio_frame" || motif === "constructivist_corner"
              ? "mono_stamp"
              : "minimal_index",
        cardSurfaceStyle:
          motif === "constructivist_corner"
            ? "outlined"
            : motif === "studio_frame" || motif === "nordic_band"
              ? "elevated"
              : "flat",
      },
    }));
  };

  const handleAutoFixContrast = () => {
    const { theme, report } = auditAndFixThemeContrast(draft);
    setDraft(theme);
    setLastAdjustedFields(report.adjustedFields);
  };

  const handleSubmit = () => {
    const { theme } = auditAndFixThemeContrast({
      ...draft,
      id: draft.id || generateId("theme"),
      name: draft.name.trim() || "Пользовательский стиль",
      description: prompt.trim() || draft.description,
      prompt: prompt.trim() || draft.prompt,
      isBuiltin: false,
      createdAt: Date.now(),
    });
    onSaveAndApply(theme);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-theme-studio-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.16 }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-[10px] border border-hairline bg-surface"
        style={{ boxShadow: "var(--shadow-modal)" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-hairline px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Palette size={18} weight="regular" className="text-[var(--accent-primary)]" />
            <div>
              <h2 id="custom-theme-studio-title" className="text-base font-semibold text-ink">
                Студия пользовательского стиля
              </h2>
              <p className="text-xs text-muted">
                Настройте палитру, шрифтовую пару и геометрию с автоматическим контролем читаемости WCAG AA.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Закрыть студию стиля"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-muted hover:bg-recess hover:text-ink cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 lg:grid-cols-12">
          {/* Controls */}
          <div className="space-y-4 lg:col-span-6">
            <div>
              <label htmlFor="studio-theme-prompt" className="block text-xs font-medium text-ink">
                Промпт оформления
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="studio-theme-prompt"
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Например: Кремовая бумага, терракотовый акцент и журнальная сетка"
                  className="h-9 flex-1 rounded-[6px] border border-hairline bg-recess px-3 text-xs text-ink placeholder:text-muted focus:border-[var(--accent-primary)] focus:bg-surface focus:outline-none"
                />
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => void handleSynthesize(prompt)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-hairline bg-chrome px-3 text-xs font-medium text-ink hover:bg-recess disabled:opacity-50 whitespace-nowrap cursor-pointer"
                >
                  <SlidersHorizontal size={14} />
                  <span>{isGenerating ? "Подбор..." : "Подобрать"}</span>
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {THEME_PROMPT_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => {
                      setPrompt(suggestion);
                      handleSynthesize(suggestion);
                    }}
                    className="rounded-[4px] border border-hairline bg-chrome px-2 py-1 text-[11px] text-muted hover:border-ink/30 hover:text-ink text-left cursor-pointer"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="studio-theme-name" className="block text-xs font-medium text-muted">
                  Название стиля
                </label>
                <input
                  id="studio-theme-name"
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                  className="mt-1 h-9 w-full rounded-[6px] border border-hairline bg-recess px-3 text-xs text-ink focus:border-[var(--accent-primary)] focus:bg-surface focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="studio-font-pair" className="block text-xs font-medium text-muted">
                  Шрифтовая пара
                </label>
                <select
                  id="studio-font-pair"
                  value={activeFontPairId}
                  onChange={(e) => handleSelectFontPair(e.target.value)}
                  className="mt-1 h-9 w-full rounded-[6px] border border-hairline bg-recess px-2.5 text-xs text-ink focus:border-[var(--accent-primary)] focus:bg-surface focus:outline-none cursor-pointer"
                >
                  {FONT_PAIR_PRESETS.map((fp) => (
                    <option key={fp.id} value={fp.id}>
                      {fp.label} — {fp.subtitle}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Motif & layout geometry */}
            <div>
              <span className="block text-xs font-medium text-muted">Композиция и рамка слайда</span>
              <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {MOTIF_PRESETS.map((m) => {
                  const active = draft.geometry.decorativeMotif === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSelectMotif(m.id)}
                      className={cn(
                        "rounded-[6px] border px-2.5 py-2 text-left transition-colors cursor-pointer",
                        active
                          ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]"
                          : "border-hairline bg-chrome hover:bg-recess"
                      )}
                    >
                      <div className="text-xs font-semibold text-ink">{m.label}</div>
                      <div className="mt-0.5 text-[11px] text-muted">{m.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <span className="block text-xs font-medium text-muted">Выравнивание титула</span>
                <div className="mt-1 grid grid-cols-2 gap-1 rounded-[6px] border border-hairline bg-recess p-0.5">
                  {[
                    { id: "left" as const, label: "Слева" },
                    { id: "center" as const, label: "По центру" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          geometry: { ...p.geometry, titleAlign: opt.id },
                        }))
                      }
                      className={cn(
                        "rounded-[4px] py-1 text-[11px] font-medium cursor-pointer",
                        (draft.geometry.titleAlign ?? "left") === opt.id
                          ? "bg-surface text-ink shadow-xs"
                          : "text-muted hover:text-ink"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-muted">Углы карточек</span>
                <div className="mt-1 grid grid-cols-3 gap-1 rounded-[6px] border border-hairline bg-recess p-0.5">
                  {[0, 6, 12].map((radius) => (
                    <button
                      key={radius}
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          geometry: { ...p.geometry, cardRadius: radius },
                        }))
                      }
                      className={cn(
                        "rounded-[4px] py-1 font-mono text-[11px] font-medium cursor-pointer",
                        draft.geometry.cardRadius === radius
                          ? "bg-surface text-ink shadow-xs"
                          : "text-muted hover:text-ink"
                      )}
                    >
                      {radius}px
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-muted">Регистр заголовков</span>
                <div className="mt-1 grid grid-cols-2 gap-1 rounded-[6px] border border-hairline bg-recess p-0.5">
                  {[
                    { id: "none" as const, label: "Обычный" },
                    { id: "uppercase" as const, label: "ПРОПИСЬ" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          typography: { ...p.typography, titleTransform: opt.id },
                        }))
                      }
                      className={cn(
                        "rounded-[4px] py-1 text-[11px] font-medium cursor-pointer",
                        (draft.typography.titleTransform ?? "none") === opt.id
                          ? "bg-surface text-ink shadow-xs"
                          : "text-muted hover:text-ink"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 4 Color Controls */}
            <div>
              <span className="block text-xs font-medium text-muted">Ключевые цвета палитры</span>
              <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(
                  [
                    { key: "background", label: "Фон слайда" },
                    { key: "surface", label: "Карточки" },
                    { key: "textPrimary", label: "Текст" },
                    { key: "accent", label: "Акцент" },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center gap-2 rounded-[6px] border border-hairline bg-chrome px-2 py-1.5 cursor-pointer"
                  >
                    <input
                      type="color"
                      value={draft.palette[item.key]}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase();
                        setLastAdjustedFields([]);
                        setDraft((p) => ({
                          ...p,
                          palette: {
                            ...p.palette,
                            [item.key]: val,
                            chartColors:
                              item.key === "accent"
                                ? [val, ...p.palette.chartColors.slice(1)]
                                : p.palette.chartColors,
                          },
                        }));
                      }}
                      className="h-6 w-6 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-ink">{item.label}</div>
                      <div className="font-mono text-[10px] text-muted">
                        {draft.palette[item.key]}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Live 16:9 Preview & Contrast Report */}
          <div className="flex flex-col gap-4 lg:col-span-6">
            <div className="rounded-[8px] border border-hairline bg-chrome p-3.5">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-ink">Живой предпросмотр слайда</span>
                <span className="text-muted">
                  {draft.typography.displayFontName} + {draft.typography.bodyFontName}
                </span>
              </div>
              <div
                className="overflow-hidden rounded-[6px] border border-hairline bg-surface"
                style={{ boxShadow: "var(--shadow-floating)" }}
              >
                <ScaledSlidePreview slide={previewRenderedSlide} theme={draft} />
              </div>
            </div>

            {/* WCAG AA Contrast card */}
            <div className="rounded-[8px] border border-hairline bg-chrome p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {liveReport.passesAA ? (
                    <CheckCircle size={17} weight="fill" className="text-[var(--status-success)]" />
                  ) : (
                    <WarningCircle size={17} weight="fill" className="text-[var(--status-warning)]" />
                  )}
                  <span className="text-xs font-semibold text-ink">
                    {liveReport.passesAA
                      ? "Контраст WCAG AA соблюдён"
                      : "Низкий контраст — будет исправлен при сохранении"}
                  </span>
                </div>

                {!liveReport.passesAA && (
                  <button
                    type="button"
                    onClick={handleAutoFixContrast}
                    className="rounded-[4px] bg-[var(--accent-primary)] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[var(--accent-hover)] cursor-pointer"
                  >
                    Исправить сейчас
                  </button>
                )}
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-2">
                <div className="rounded-[4px] border border-hairline bg-surface px-2.5 py-1.5">
                  <div className="text-[10px] text-muted">Основной текст</div>
                  <div className="font-mono text-xs font-semibold text-ink">
                    {liveReport.textPrimaryRatio}:1{" "}
                    <span className="text-[10px] font-normal text-muted">(&gt;=4.5)</span>
                  </div>
                </div>
                <div className="rounded-[4px] border border-hairline bg-surface px-2.5 py-1.5">
                  <div className="text-[10px] text-muted">Вторичный текст</div>
                  <div className="font-mono text-xs font-semibold text-ink">
                    {liveReport.textSecondaryRatio}:1{" "}
                    <span className="text-[10px] font-normal text-muted">(&gt;=4.5)</span>
                  </div>
                </div>
                <div className="rounded-[4px] border border-hairline bg-surface px-2.5 py-1.5">
                  <div className="text-[10px] text-muted">Акцент</div>
                  <div className="font-mono text-xs font-semibold text-ink">
                    {liveReport.accentRatio}:1{" "}
                    <span className="text-[10px] font-normal text-muted">(&gt;=3.0)</span>
                  </div>
                </div>
              </div>

              {liveReport.adjustedFields.length > 0 && (
                <p className="mt-2 text-[11px] text-muted">
                  Автокоррекция читаемости применена к:{" "}
                  <span className="font-medium text-ink">
                    {liveReport.adjustedFields.join(", ")}
                  </span>
                  .
                </p>
              )}

              <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-muted">
                <span>Встроенные пресеты ({BUILTIN_THEMES.length}) также откалиброваны по AA.</span>
                {providerBadge && (
                  <span className="font-mono text-[10px] text-ink">{providerBadge}</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-hairline px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-[6px] border border-hairline bg-chrome px-4 text-xs font-medium text-ink hover:bg-recess cursor-pointer"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--accent-primary)] px-4 text-xs font-medium text-white hover:bg-[var(--accent-hover)] cursor-pointer"
          >
            <Check size={14} weight="bold" />
            <span>Сохранить и применить</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
