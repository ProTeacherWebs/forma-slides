"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { Check, Plus, Trash, X } from "@phosphor-icons/react";
import { ChartElement, ThemeDefinition } from "@/types/presentation";
import { SlideChart } from "@/components/charts/slide-chart";
import { cn } from "@/lib/utils";

const CHART_KINDS: Array<{ id: ChartElement["chartKind"]; label: string }> = [
  { id: "bar", label: "Столбчатая" },
  { id: "line", label: "Линейная" },
  { id: "area", label: "Площадная" },
  { id: "pie", label: "Круговая" },
  { id: "donut", label: "Кольцевая" },
];

interface ChartEditorModalProps {
  element: ChartElement | null;
  theme: ThemeDefinition;
  onSave: (next: ChartElement) => void;
  onClose: () => void;
}

export function ChartEditorModal({
  element,
  theme,
  onSave,
  onClose,
}: ChartEditorModalProps) {
  const [draft, setDraft] = useState<ChartElement | null>(() =>
    element ? structuredClone(element) : null
  );

  React.useEffect(() => {
    setDraft(element ? structuredClone(element) : null);
  }, [element]);

  if (!element || !draft) return null;

  const updateCategory = (idx: number, val: string) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const cats = [...prev.categories];
      cats[idx] = val;
      return { ...prev, categories: cats };
    });
  };

  const addCategory = () => {
    setDraft((prev) => {
      if (!prev) return prev;
      const nextIdx = prev.categories.length + 1;
      return {
        ...prev,
        categories: [...prev.categories, `Кат. ${nextIdx}`],
        series: prev.series.map((s) => ({
          ...s,
          values: [...s.values, 20],
        })),
      };
    });
  };

  const removeCategory = (idx: number) => {
    setDraft((prev) => {
      if (!prev || prev.categories.length <= 1) return prev;
      return {
        ...prev,
        categories: prev.categories.filter((_, i) => i !== idx),
        series: prev.series.map((s) => ({
          ...s,
          values: s.values.filter((_, i) => i !== idx),
        })),
      };
    });
  };

  const addSeries = () => {
    setDraft((prev) => {
      if (!prev || prev.series.length >= 4) return prev;
      const palette = theme.palette.chartColors;
      const nextColor = palette[prev.series.length % palette.length];
      return {
        ...prev,
        series: [
          ...prev.series,
          {
            name: `Серия ${prev.series.length + 1}`,
            values: prev.categories.map(() => 25),
            color: nextColor,
          },
        ],
      };
    });
  };

  const removeSeries = (sIdx: number) => {
    setDraft((prev) => {
      if (!prev || prev.series.length <= 1) return prev;
      return {
        ...prev,
        series: prev.series.filter((_, i) => i !== sIdx),
      };
    });
  };

  const updateCell = (sIdx: number, cIdx: number, raw: string) => {
    const num = Number(raw);
    if (Number.isNaN(num)) return;
    setDraft((prev) => {
      if (!prev) return prev;
      const nextSeries = prev.series.map((s, i) => {
        if (i !== sIdx) return s;
        const vals = [...s.values];
        vals[cIdx] = num;
        return { ...s, values: vals };
      });
      return { ...prev, series: nextSeries };
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="chart-editor-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.16 }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-[10px] border border-hairline bg-surface"
        style={{ boxShadow: "var(--shadow-modal)" }}
      >
        <div className="flex items-center justify-between border-b border-hairline px-5 py-3.5">
          <div>
            <h2 id="chart-editor-title" className="text-base font-semibold text-ink">
              Редактор диаграммы и данных
            </h2>
            <p className="text-xs text-muted">
              Значения обновляются на живом превью и сохраняются в нативных диаграммах PPTX.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть редактор диаграммы"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-muted hover:bg-recess hover:text-ink cursor-pointer"
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 lg:grid-cols-12">
          {/* Left: Form + Data Table */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="chart-title-input" className="block text-xs font-medium text-muted">
                  Заголовок диаграммы
                </label>
                <input
                  id="chart-title-input"
                  type="text"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="mt-1 h-9 w-full rounded-[6px] border border-hairline bg-recess px-3 text-xs font-medium text-ink focus:border-[var(--accent-primary)] focus:bg-surface focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-muted">Отображение</span>
                <div className="mt-1 flex h-9 items-center gap-4 rounded-[6px] border border-hairline bg-recess px-3 text-xs text-ink">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.showLegend}
                      onChange={(e) => setDraft({ ...draft, showLegend: e.target.checked })}
                      className="accent-[var(--accent-primary)]"
                    />
                    <span>Легенда</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.showValues}
                      onChange={(e) => setDraft({ ...draft, showValues: e.target.checked })}
                      className="accent-[var(--accent-primary)]"
                    />
                    <span>Значения</span>
                  </label>
                </div>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-muted">Тип графика</span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {CHART_KINDS.map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, chartKind: k.id })}
                    className={cn(
                      "rounded-[6px] border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      draft.chartKind === k.id
                        ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                        : "border-hairline bg-chrome text-ink hover:bg-recess"
                    )}
                  >
                    {k.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Spreadsheet table */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink">Таблица значений</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={addCategory}
                    className="inline-flex h-7 items-center gap-1 rounded-[4px] border border-hairline bg-chrome px-2 text-[11px] font-medium text-ink hover:bg-recess cursor-pointer"
                  >
                    <Plus size={12} weight="bold" />
                    <span>Строка (категория)</span>
                  </button>
                  {draft.chartKind !== "pie" && draft.chartKind !== "donut" && (
                    <button
                      type="button"
                      disabled={draft.series.length >= 4}
                      onClick={addSeries}
                      className="inline-flex h-7 items-center gap-1 rounded-[4px] border border-hairline bg-chrome px-2 text-[11px] font-medium text-ink hover:bg-recess disabled:opacity-40 cursor-pointer"
                    >
                      <Plus size={12} weight="bold" />
                      <span>Серия</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-2 overflow-x-auto rounded-[6px] border border-hairline">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-hairline bg-recess">
                      <th className="px-2.5 py-2 text-left font-medium text-muted">Категория</th>
                      {draft.series.map((s, sIdx) => (
                        <th key={sIdx} className="px-2 py-2 text-left">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={
                                s.color ||
                                theme.palette.chartColors[
                                  sIdx % theme.palette.chartColors.length
                                ]
                              }
                              onChange={(e) => {
                                const val = e.target.value;
                                setDraft((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        series: prev.series.map((item, i) =>
                                          i === sIdx ? { ...item, color: val } : item
                                        ),
                                      }
                                    : prev
                                );
                              }}
                              aria-label={`Цвет серии ${s.name}`}
                              className="h-5 w-5 shrink-0 cursor-pointer rounded border border-hairline bg-transparent p-0"
                            />
                            <input
                              type="text"
                              value={s.name}
                              onChange={(e) => {
                                const val = e.target.value;
                                setDraft((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        series: prev.series.map((item, i) =>
                                          i === sIdx ? { ...item, name: val } : item
                                        ),
                                      }
                                    : prev
                                );
                              }}
                              className="h-7 w-24 rounded-[4px] border border-hairline bg-surface px-1.5 text-xs font-medium text-ink focus:border-[var(--accent-primary)] focus:outline-none"
                            />
                            {draft.series.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeSeries(sIdx)}
                                aria-label="Удалить серию"
                                className="text-muted hover:text-[var(--status-danger)] cursor-pointer"
                              >
                                <Trash size={12} />
                              </button>
                            )}
                          </div>
                        </th>
                      ))}
                      <th className="w-8" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {draft.categories.map((cat, cIdx) => (
                      <tr key={cIdx}>
                        <td className="p-1.5">
                          <input
                            type="text"
                            value={cat}
                            onChange={(e) => updateCategory(cIdx, e.target.value)}
                            className="h-7 w-full rounded-[4px] border border-hairline bg-chrome px-2 text-xs text-ink focus:border-[var(--accent-primary)] focus:bg-surface focus:outline-none"
                          />
                        </td>
                        {draft.series.map((s, sIdx) => (
                          <td key={sIdx} className="p-1.5">
                            <input
                              type="number"
                              value={s.values[cIdx] ?? 0}
                              onChange={(e) => updateCell(sIdx, cIdx, e.target.value)}
                              className="h-7 w-full rounded-[4px] border border-hairline bg-chrome px-2 font-mono text-xs text-ink focus:border-[var(--accent-primary)] focus:bg-surface focus:outline-none"
                            />
                          </td>
                        ))}
                        <td className="p-1.5 text-center">
                          {draft.categories.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeCategory(cIdx)}
                              aria-label="Удалить строку"
                              className="inline-flex h-7 w-7 items-center justify-center rounded text-muted hover:text-[var(--status-danger)] cursor-pointer"
                            >
                              <Trash size={13} />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right: Live Preview */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-[8px] border border-hairline bg-recess p-4">
            <span className="mb-2 text-xs font-medium text-muted">Предпросмотр на слайде</span>
            <div className="h-[300px] w-full overflow-hidden rounded-[6px]">
              <SlideChart element={draft} theme={theme} interactive />
            </div>
            <p className="mt-2 text-[11px] text-muted">
              Наведите курсор на столбец, точку или сектор для проверки значений.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-hairline bg-chrome px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-[6px] border border-hairline bg-surface px-4 text-xs font-medium text-ink hover:bg-recess cursor-pointer"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--accent-primary)] px-4 text-xs font-medium text-white hover:bg-[var(--accent-hover)] cursor-pointer"
          >
            <Check size={14} weight="bold" />
            <span>Сохранить данные</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
