"use client";

import {
  TextAlignCenter,
  TextAlignLeft,
  TextAlignRight,
  TextB,
  TextItalic,
  TextUnderline,
  Trash,
} from "@phosphor-icons/react";
import { TextElement } from "@/types/presentation";
import { cn } from "@/lib/utils";

interface FloatingTextToolbarProps {
  element: TextElement;
  onBeforeContinuousChange?: () => void;
  onUpdateStyle: (patch: Partial<TextElement["style"]>, recordHistory?: boolean) => void;
  onDelete: () => void;
}

export function FloatingTextToolbar({
  element,
  onBeforeContinuousChange,
  onUpdateStyle,
  onDelete,
}: FloatingTextToolbarProps) {
  const { style } = element;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="flex flex-wrap items-center gap-1.5 rounded-[8px] border border-hairline bg-surface/95 px-2.5 py-1.5 backdrop-blur-md"
      style={{ boxShadow: "var(--shadow-floating)" }}
    >
      {/* Font size slider */}
      <div className="flex items-center gap-2 pr-2 border-r border-hairline">
        <span className="text-[11px] font-medium text-muted whitespace-nowrap">Размер</span>
        <input
          type="range"
          min={12}
          max={88}
          value={style.fontSize}
          onPointerDown={() => onBeforeContinuousChange?.()}
          onTouchStart={() => onBeforeContinuousChange?.()}
          onChange={(e) => onUpdateStyle({ fontSize: Number(e.target.value) }, false)}
          aria-label="Размер шрифта"
          className="forma-slider w-24"
        />
        <span className="w-9 text-right font-mono text-xs font-medium text-ink">
          {style.fontSize}px
        </span>
      </div>

      {/* B / I / U */}
      <div className="flex items-center gap-0.5 pr-2 border-r border-hairline">
        <button
          type="button"
          title="Жирный"
          aria-label="Жирный"
          onClick={() => onUpdateStyle({ fontWeight: style.fontWeight >= 600 ? 400 : 700 })}
          className={cn(
            "inline-flex h-8 w-8 items-center justify-center rounded-[4px] transition-colors cursor-pointer",
            style.fontWeight >= 600
              ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
              : "text-ink hover:bg-recess"
          )}
        >
          <TextB size={15} weight="bold" />
        </button>
        <button
          type="button"
          title="Курсив"
          aria-label="Курсив"
          onClick={() =>
            onUpdateStyle({ fontStyle: style.fontStyle === "italic" ? "normal" : "italic" })
          }
          className={cn(
            "inline-flex h-8 w-8 items-center justify-center rounded-[4px] transition-colors cursor-pointer",
            style.fontStyle === "italic"
              ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
              : "text-ink hover:bg-recess"
          )}
        >
          <TextItalic size={15} weight="regular" />
        </button>
        <button
          type="button"
          title="Подчёркнутый"
          aria-label="Подчёркнутый"
          onClick={() =>
            onUpdateStyle({
              textDecoration: style.textDecoration === "underline" ? "none" : "underline",
            })
          }
          className={cn(
            "inline-flex h-8 w-8 items-center justify-center rounded-[4px] transition-colors cursor-pointer",
            style.textDecoration === "underline"
              ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
              : "text-ink hover:bg-recess"
          )}
        >
          <TextUnderline size={15} weight="regular" />
        </button>
      </div>

      {/* Alignment */}
      <div className="flex items-center gap-0.5 pr-2 border-r border-hairline">
        {[
          { align: "left" as const, icon: TextAlignLeft, label: "По левому краю" },
          { align: "center" as const, icon: TextAlignCenter, label: "По центру" },
          { align: "right" as const, icon: TextAlignRight, label: "По правому краю" },
        ].map((item) => {
          const Icon = item.icon;
          const active = style.textAlign === item.align;
          return (
            <button
              key={item.align}
              type="button"
              title={item.label}
              aria-label={item.label}
              onClick={() => onUpdateStyle({ textAlign: item.align })}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-[4px] transition-colors cursor-pointer",
                active
                  ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                  : "text-ink hover:bg-recess"
              )}
            >
              <Icon size={15} weight="regular" />
            </button>
          );
        })}
      </div>

      <button
        type="button"
        title="Удалить блок"
        aria-label="Удалить блок"
        onClick={onDelete}
        className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-muted transition-colors hover:bg-recess hover:text-[var(--status-danger)] cursor-pointer"
      >
        <Trash size={15} weight="regular" />
      </button>
    </div>
  );
}
