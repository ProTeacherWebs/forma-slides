"use client";

import { motion } from "motion/react";
import { Check, X } from "@phosphor-icons/react";
import { Slide, ThemeDefinition } from "@/types/presentation";
import { ScaledSlidePreview } from "@/components/editor/slide-renderer";

interface AiDiffPreviewModalProps {
  open: boolean;
  instruction: string;
  scopeLabel: string;
  providerLabel: string;
  beforeSlide: Slide;
  afterSlide: Slide;
  theme: ThemeDefinition;
  affectedCount: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export function AiDiffPreviewModal({
  open,
  instruction,
  scopeLabel,
  providerLabel,
  beforeSlide,
  afterSlide,
  theme,
  affectedCount,
  onConfirm,
  onCancel,
}: AiDiffPreviewModalProps) {
  if (!open) return null;

  const beforeTexts = beforeSlide.elements
    .filter((e) => e.type === "text")
    .map((e) => (e.type === "text" ? e.content : ""))
    .join("\n");
  const afterTexts = afterSlide.elements
    .filter((e) => e.type === "text")
    .map((e) => (e.type === "text" ? e.content : ""))
    .join("\n");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-diff-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.18 }}
        className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-[10px] border border-hairline bg-surface"
        style={{ boxShadow: "var(--shadow-modal)" }}
      >
        <div className="flex items-start justify-between gap-4 border-b border-hairline px-5 py-4">
          <div>
            <h2 id="ai-diff-title" className="text-base font-semibold text-ink">
              Предпросмотр изменений «До и После»
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
              <span>Команда: «{instruction}»</span>
              <span>
                Область: {scopeLabel} (<span className="font-mono">{affectedCount}</span> сл.)
              </span>
              <span>Модель: {providerLabel}</span>
            </div>
          </div>
          <button
            type="button"
            aria-label="Закрыть"
            onClick={onCancel}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-muted hover:bg-recess hover:text-ink cursor-pointer"
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-[8px] border border-hairline bg-recess p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="rounded-[4px] bg-[var(--status-danger)]/15 px-2 py-0.5 text-[11px] font-semibold text-[var(--status-danger)]">
                  До
                </span>
                <span className="text-[11px] text-muted">
                  Слайд <span className="font-mono">{beforeSlide.index + 1}</span>
                </span>
              </div>
              <div className="overflow-hidden rounded-[6px] border border-hairline bg-surface">
                <ScaledSlidePreview slide={beforeSlide} theme={theme} />
              </div>
            </div>

            <div className="rounded-[8px] border border-[var(--status-success)]/40 bg-recess p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="rounded-[4px] bg-[var(--status-success)]/15 px-2 py-0.5 text-[11px] font-semibold text-[var(--status-success)]">
                  После
                </span>
                <span className="text-[11px] text-muted">
                  Слайд <span className="font-mono">{afterSlide.index + 1}</span>
                </span>
              </div>
              <div className="overflow-hidden rounded-[6px] border border-hairline bg-surface">
                <ScaledSlidePreview slide={afterSlide} theme={theme} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-[6px] border border-hairline bg-chrome p-3">
              <div className="text-[11px] font-semibold text-[var(--status-danger)]">
                Было (текст)
              </div>
              <pre className="mt-1.5 whitespace-pre-wrap font-sans text-xs text-muted">
                {beforeTexts || "Нет текстовых блоков"}
              </pre>
            </div>
            <div className="rounded-[6px] border border-hairline bg-chrome p-3">
              <div className="text-[11px] font-semibold text-[var(--status-success)]">
                Станет (текст)
              </div>
              <pre className="mt-1.5 whitespace-pre-wrap font-sans text-xs text-ink">
                {afterTexts || "Нет текстовых блоков"}
              </pre>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline bg-chrome px-5 py-3.5">
          <span className="text-xs text-muted">
            После применения всю операцию можно откатить одним действием Undo.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="h-9 rounded-[6px] border border-hairline bg-surface px-4 text-xs font-medium text-ink hover:bg-recess whitespace-nowrap cursor-pointer"
            >
              Отменить
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--accent-primary)] px-4 text-xs font-medium text-white hover:bg-[var(--accent-hover)] whitespace-nowrap cursor-pointer"
            >
              <Check size={14} weight="bold" />
              <span>Применить изменения</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
