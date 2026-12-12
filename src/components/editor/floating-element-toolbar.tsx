"use client";

import { ArrowDown, ArrowUp, Copy, Trash } from "@phosphor-icons/react";
import { SlideElement } from "@/types/presentation";

const TYPE_LABELS: Record<SlideElement["type"], string> = {
  text: "Текст",
  chart: "Диаграмма",
  table: "Таблица",
  diagram: "Блок-схема",
  image: "Изображение",
  shape: "Фигура",
};

interface FloatingElementToolbarProps {
  element: SlideElement;
  onBringForward: () => void;
  onSendBackward: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function FloatingElementToolbar({
  element,
  onBringForward,
  onSendBackward,
  onDuplicate,
  onDelete,
}: FloatingElementToolbarProps) {
  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="flex items-center gap-2 rounded-[8px] border border-hairline bg-surface/95 px-3 py-1.5 backdrop-blur-md"
      style={{ boxShadow: "var(--shadow-floating)" }}
    >
      <span className="text-xs font-semibold text-ink">
        {TYPE_LABELS[element.type]}
      </span>
      <span className="font-mono text-[11px] text-muted">
        {Math.round(element.width)}×{Math.round(element.height)}
      </span>

      <div className="h-4 w-px bg-hairline" />

      <div className="flex items-center gap-0.5">
        <button
          type="button"
          title="На передний план"
          aria-label="На передний план"
          onClick={onBringForward}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-ink transition-colors hover:bg-recess cursor-pointer"
        >
          <ArrowUp size={14} />
        </button>
        <button
          type="button"
          title="На задний план"
          aria-label="На задний план"
          onClick={onSendBackward}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-ink transition-colors hover:bg-recess cursor-pointer"
        >
          <ArrowDown size={14} />
        </button>
        <button
          type="button"
          title="Дублировать (Ctrl+D)"
          aria-label="Дублировать элемент"
          onClick={onDuplicate}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-ink transition-colors hover:bg-recess cursor-pointer"
        >
          <Copy size={14} />
        </button>
        <button
          type="button"
          title="Удалить (Delete)"
          aria-label="Удалить элемент"
          onClick={onDelete}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-muted transition-colors hover:bg-recess hover:text-[var(--status-danger)] cursor-pointer"
        >
          <Trash size={15} />
        </button>
      </div>
    </div>
  );
}
