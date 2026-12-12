"use client";

import { motion } from "motion/react";
import { ArrowCounterClockwise, X } from "@phosphor-icons/react";
import { ProjectVersion, ThemeDefinition } from "@/types/presentation";
import { resolveTheme } from "@/lib/themes/builtin-themes";
import { ScaledSlidePreview } from "@/components/editor/slide-renderer";
import { formatRelativeTime } from "@/lib/utils";

interface VersionPreviewModalProps {
  version: ProjectVersion | null;
  customThemes: ThemeDefinition[];
  onRestore: (versionId: string) => void;
  onClose: () => void;
}

export function VersionPreviewModal({
  version,
  customThemes,
  onRestore,
  onClose,
}: VersionPreviewModalProps) {
  if (!version) return null;

  const theme = resolveTheme(version.themeId, customThemes);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="version-preview-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.16 }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-[10px] border border-hairline bg-surface"
        style={{ boxShadow: "var(--shadow-modal)" }}
      >
        <div className="flex items-start justify-between gap-4 border-b border-hairline px-5 py-4">
          <div>
            <h2 id="version-preview-title" className="text-base font-semibold text-ink">
              {version.label}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
              <span>
                <span className="font-mono">{version.slidesCount}</span> слайдов
              </span>
              <span>Стиль: {theme.name}</span>
              <span>Сохранено {formatRelativeTime(version.createdAt)}</span>
            </div>
          </div>
          <button
            type="button"
            aria-label="Закрыть предпросмотр"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-muted hover:bg-recess hover:text-ink cursor-pointer"
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto bg-recess p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {version.slidesSnapshot.map((slide, idx) => (
              <div
                key={slide.id}
                className="overflow-hidden rounded-[6px] border border-hairline bg-surface p-1.5"
              >
                <div className="mb-1 flex items-center justify-between px-1">
                  <span className="font-mono text-[10px] font-medium text-muted">
                    Слайд {String(idx + 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="overflow-hidden rounded-[4px] border border-hairline">
                  <ScaledSlidePreview slide={slide} theme={theme} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-hairline bg-chrome px-5 py-3.5">
          <span className="text-xs text-muted">
            Текущее состояние сохранится в истории Undo перед восстановлением.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-[6px] border border-hairline bg-surface px-4 text-xs font-medium text-ink hover:bg-recess whitespace-nowrap cursor-pointer"
            >
              Закрыть
            </button>
            <button
              type="button"
              onClick={() => {
                onRestore(version.id);
                onClose();
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--accent-primary)] px-4 text-xs font-medium text-white hover:bg-[var(--accent-hover)] whitespace-nowrap cursor-pointer"
            >
              <ArrowCounterClockwise size={14} weight="bold" />
              <span>Восстановить эту версию</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
