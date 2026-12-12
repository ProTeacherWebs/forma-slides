"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Plus, Trash } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { Slide, ThemeDefinition } from "@/types/presentation";
import { ScaledSlidePreview } from "@/components/editor/slide-renderer";
import { cn } from "@/lib/utils";

interface SlideRailProps {
  slides: Slide[];
  activeSlideId: string;
  theme: ThemeDefinition;
  streamingTotal?: number | null;
  onSelectSlide: (slideId: string) => void;
  onAddSlide: () => void;
  onDuplicateSlide: (slideId: string) => void;
  onDeleteSlide: (slideId: string) => void;
  onMoveSlide: (fromIndex: number, toIndex: number) => void;
}

export function SlideRail({
  slides,
  activeSlideId,
  theme,
  streamingTotal,
  onSelectSlide,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onMoveSlide,
}: SlideRailProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  return (
    <aside
      aria-label="Список слайдов"
      className="flex shrink-0 flex-row items-center gap-2.5 overflow-x-auto border-t border-hairline bg-surface p-2.5 md:h-full md:w-[216px] md:flex-col md:items-stretch md:overflow-x-hidden md:overflow-y-auto md:border-t-0 md:border-r md:p-3"
    >
      <div className="hidden items-center justify-between md:flex">
        <span className="text-xs font-semibold text-ink">
          Слайды <span className="font-mono text-muted">({slides.length})</span>
        </span>
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={onAddSlide}
          title="Добавить слайд"
          className="inline-flex h-7 items-center gap-1 rounded-[4px] border border-hairline bg-chrome px-2 text-[11px] font-medium text-ink transition-colors hover:bg-recess whitespace-nowrap cursor-pointer"
        >
          <Plus size={12} weight="bold" />
          <span>Слайд</span>
        </motion.button>
      </div>

      {slides.map((slide, idx) => {
        const active = slide.id === activeSlideId;
        const isDropTarget = dropIndex === idx && dragIndex !== null && dragIndex !== idx;

        return (
          <motion.div
            key={slide.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            draggable
            onDragStart={(e) => {
              const evt = e as unknown as React.DragEvent<HTMLDivElement>;
              setDragIndex(idx);
              if (evt.dataTransfer) {
                evt.dataTransfer.effectAllowed = "move";
                evt.dataTransfer.setData("text/plain", String(idx));
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              if (dropIndex !== idx) setDropIndex(idx);
            }}
            onDragLeave={() => {
              if (dropIndex === idx) setDropIndex(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragIndex !== null && dragIndex !== idx) {
                onMoveSlide(dragIndex, idx);
              }
              setDragIndex(null);
              setDropIndex(null);
            }}
            onDragEnd={() => {
              setDragIndex(null);
              setDropIndex(null);
            }}
            className={cn(
              "group relative shrink-0 rounded-[6px] border p-1.5 transition-colors w-[144px] md:w-full cursor-grab active:cursor-grabbing",
              active
                ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]"
                : "border-hairline bg-chrome hover:border-ink/25",
              dragIndex === idx && "opacity-50",
              isDropTarget && "ring-2 ring-[var(--accent-primary)]"
            )}
          >
            <button
              type="button"
              onClick={() => onSelectSlide(slide.id)}
              className="block w-full text-left cursor-pointer focus:outline-none"
            >
              <div className="mb-1 flex items-center justify-between px-0.5">
                <span className="font-mono text-[10px] font-medium text-muted">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                {slide.overflowWarning && (
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-warning)]" />
                )}
              </div>
              <div className="overflow-hidden rounded-[4px] border border-hairline bg-surface">
                <ScaledSlidePreview slide={slide} theme={theme} />
              </div>
            </button>

            <div className="mt-1 hidden items-center justify-end gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 md:flex">
              <button
                type="button"
                disabled={idx === 0}
                title="Переместить выше"
                aria-label="Переместить выше"
                onClick={() => onMoveSlide(idx, idx - 1)}
                className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] text-muted hover:bg-surface hover:text-ink disabled:opacity-30 cursor-pointer"
              >
                <ArrowUp size={12} />
              </button>
              <button
                type="button"
                disabled={idx === slides.length - 1}
                title="Переместить ниже"
                aria-label="Переместить ниже"
                onClick={() => onMoveSlide(idx, idx + 1)}
                className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] text-muted hover:bg-surface hover:text-ink disabled:opacity-30 cursor-pointer"
              >
                <ArrowDown size={12} />
              </button>
              <button
                type="button"
                title="Дублировать слайд"
                aria-label="Дублировать слайд"
                onClick={() => onDuplicateSlide(slide.id)}
                className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] text-muted hover:bg-surface hover:text-ink cursor-pointer"
              >
                <Copy size={12} />
              </button>
              {slides.length > 1 && (
                <button
                  type="button"
                  title="Удалить слайд"
                  aria-label="Удалить слайд"
                  onClick={() => onDeleteSlide(slide.id)}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] text-muted hover:bg-surface hover:text-[var(--status-danger)] cursor-pointer"
                >
                  <Trash size={12} />
                </button>
              )}
            </div>
          </motion.div>
        );
      })}

      {streamingTotal && slides.length < streamingTotal && (
        <div className="shrink-0 rounded-[6px] border border-dashed border-hairline bg-recess/60 p-2 w-[144px] md:w-full">
          <div className="mb-1 font-mono text-[10px] text-muted">
            {String(slides.length + 1).padStart(2, "0")} · генерация…
          </div>
          <div className="aspect-video w-full animate-pulse rounded-[4px] bg-recess" />
        </div>
      )}

      <button
        type="button"
        onClick={onAddSlide}
        aria-label="Добавить слайд"
        className="inline-flex h-[74px] w-11 shrink-0 items-center justify-center rounded-[6px] border border-dashed border-hairline bg-chrome text-muted hover:border-[var(--accent-primary)] hover:text-ink md:hidden cursor-pointer"
      >
        <Plus size={18} weight="bold" />
      </button>
    </aside>
  );
}
