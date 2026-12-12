"use client";

import {
  ArrowDown,
  ArrowUp,
  Copy,
  ListBullets,
  ListNumbers,
  TextAlignCenter,
  TextAlignLeft,
  TextAlignRight,
  TextB,
  TextItalic,
  TextUnderline,
  Trash,
} from "@phosphor-icons/react";
import { TextElement, ThemeDefinition } from "@/types/presentation";
import { cn } from "@/lib/utils";

interface FloatingTextToolbarProps {
  element: TextElement;
  theme: ThemeDefinition;
  onBeforeContinuousChange?: () => void;
  onUpdateStyle: (patch: Partial<TextElement["style"]>, recordHistory?: boolean) => void;
  onDuplicate: () => void;
  onBringForward: () => void;
  onSendBackward: () => void;
  onDelete: () => void;
}

export function FloatingTextToolbar({
  element,
  theme,
  onBeforeContinuousChange,
  onUpdateStyle,
  onDuplicate,
  onBringForward,
  onSendBackward,
  onDelete,
}: FloatingTextToolbarProps) {
  const { style } = element;
  const listType = style.listType || "none";

  const colorSwatches = [
    theme.palette.textPrimary,
    theme.palette.textSecondary,
    theme.palette.accent,
    "#FFFFFF",
    "#111111",
  ].filter((c, i, arr) => arr.indexOf(c) === i);

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="flex flex-wrap items-center gap-1.5 rounded-[8px] border border-hairline bg-surface/95 px-2.5 py-1.5 backdrop-blur-md"
      style={{ boxShadow: "var(--shadow-floating)" }}
    >
      {/* Font size slider */}
      <div className="flex items-center gap-2 pr-2 border-r border-hairline">
        <span className="text-[11px] font-medium text-muted whitespace-nowrap">Размер</span>
        <input
          type="range"
          min={10}
          max={96}
          value={style.fontSize}
          onPointerDown={() => onBeforeContinuousChange?.()}
          onTouchStart={() => onBeforeContinuousChange?.()}
          onChange={(e) => onUpdateStyle({ fontSize: Number(e.target.value) }, false)}
          aria-label="Размер шрифта"
          className="forma-slider w-24"
        />
        <span className="w-10 text-right font-mono text-xs font-medium text-ink">
          {style.fontSize}px
        </span>
      </div>

      {/* B / I / U */}
      <div className="flex items-center gap-0.5 pr-2 border-r border-hairline">
        <button
          type="button"
          title="Жирный"
          aria-label="Жирный"
          onMouseDown={(e) => e.preventDefault()}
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
          onMouseDown={(e) => e.preventDefault()}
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
          onMouseDown={(e) => e.preventDefault()}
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

      {/* Alignment & Lists */}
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
              onMouseDown={(e) => e.preventDefault()}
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

        <button
          type="button"
          title="Маркированный список"
          aria-label="Маркированный список"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() =>
            onUpdateStyle({ listType: listType === "bullet" ? "none" : "bullet" })
          }
          className={cn(
            "inline-flex h-8 w-8 items-center justify-center rounded-[4px] transition-colors cursor-pointer",
            listType === "bullet"
              ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
              : "text-ink hover:bg-recess"
          )}
        >
          <ListBullets size={15} weight="regular" />
        </button>
        <button
          type="button"
          title="Нумерованный список"
          aria-label="Нумерованный список"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() =>
            onUpdateStyle({ listType: listType === "numbered" ? "none" : "numbered" })
          }
          className={cn(
            "inline-flex h-8 w-8 items-center justify-center rounded-[4px] transition-colors cursor-pointer",
            listType === "numbered"
              ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
              : "text-ink hover:bg-recess"
          )}
        >
          <ListNumbers size={15} weight="regular" />
        </button>
      </div>

      {/* Text color swatches + picker */}
      <div className="flex items-center gap-1 pr-2 border-r border-hairline">
        {colorSwatches.map((hex) => (
          <button
            key={hex}
            type="button"
            title={`Цвет ${hex}`}
            aria-label={`Цвет текста ${hex}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onUpdateStyle({ color: hex })}
            className={cn(
              "h-5 w-5 rounded-full border transition-transform hover:scale-110 cursor-pointer",
              style.color.toLowerCase() === hex.toLowerCase()
                ? "ring-2 ring-[var(--accent-primary)] ring-offset-1"
                : "border-hairline"
            )}
            style={{ backgroundColor: hex }}
          />
        ))}
        <input
          type="color"
          value={style.color.startsWith("#") ? style.color : "#141413"}
          onChange={(e) => onUpdateStyle({ color: e.target.value })}
          title="Произвольный цвет текста"
          aria-label="Произвольный цвет текста"
          className="h-6 w-6 cursor-pointer rounded-[4px] border border-hairline bg-transparent p-0"
        />
      </div>

      {/* Layers & Actions */}
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          title="На передний план"
          aria-label="На передний план"
          onMouseDown={(e) => e.preventDefault()}
          onClick={onBringForward}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-ink transition-colors hover:bg-recess cursor-pointer"
        >
          <ArrowUp size={14} />
        </button>
        <button
          type="button"
          title="На задний план"
          aria-label="На задний план"
          onMouseDown={(e) => e.preventDefault()}
          onClick={onSendBackward}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-ink transition-colors hover:bg-recess cursor-pointer"
        >
          <ArrowDown size={14} />
        </button>
        <button
          type="button"
          title="Дублировать блок (Ctrl+D)"
          aria-label="Дублировать блок"
          onMouseDown={(e) => e.preventDefault()}
          onClick={onDuplicate}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-ink transition-colors hover:bg-recess cursor-pointer"
        >
          <Copy size={14} />
        </button>
        <button
          type="button"
          title="Удалить блок (Delete)"
          aria-label="Удалить блок"
          onMouseDown={(e) => e.preventDefault()}
          onClick={onDelete}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-muted transition-colors hover:bg-recess hover:text-[var(--status-danger)] cursor-pointer"
        >
          <Trash size={15} weight="regular" />
        </button>
      </div>
    </div>
  );
}
