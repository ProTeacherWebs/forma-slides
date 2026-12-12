"use client";

import {
  ArrowDown,
  ArrowUp,
  ChartBar,
  Copy,
  FlowArrow,
  Image as ImageIcon,
  Minus,
  Plus,
  Trash,
} from "@phosphor-icons/react";
import {
  ChartElement,
  ShapeElement,
  SlideElement,
  ThemeDefinition,
} from "@/types/presentation";
import { cn } from "@/lib/utils";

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
  theme: ThemeDefinition;
  onEditChart?: () => void;
  onChangeChartKind?: (kind: ChartElement["chartKind"]) => void;
  onAddTableRow?: () => void;
  onRemoveTableRow?: () => void;
  onAddTableCol?: () => void;
  onRemoveTableCol?: () => void;
  onEditDiagram?: () => void;
  onEditImage?: () => void;
  onUpdateShape?: (patch: Partial<ShapeElement>) => void;
  onBringForward: () => void;
  onSendBackward: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function FloatingElementToolbar({
  element,
  theme,
  onEditChart,
  onChangeChartKind,
  onAddTableRow,
  onRemoveTableRow,
  onAddTableCol,
  onRemoveTableCol,
  onEditDiagram,
  onEditImage,
  onUpdateShape,
  onBringForward,
  onSendBackward,
  onDuplicate,
  onDelete,
}: FloatingElementToolbarProps) {
  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="flex flex-wrap items-center gap-2 rounded-[8px] border border-hairline bg-surface/95 px-3 py-1.5 backdrop-blur-md"
      style={{ boxShadow: "var(--shadow-floating)" }}
    >
      <span className="text-xs font-semibold text-ink">
        {TYPE_LABELS[element.type]}
      </span>
      <span className="font-mono text-[11px] text-muted">
        {Math.round(element.width)}×{Math.round(element.height)}
      </span>

      <div className="h-4 w-px bg-hairline" />

      {element.type === "chart" && (
        <>
          <button
            type="button"
            onClick={onEditChart}
            className="inline-flex h-7 items-center gap-1.5 rounded-[4px] bg-[var(--accent-primary)] px-2.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] whitespace-nowrap cursor-pointer"
          >
            <ChartBar size={14} weight="bold" />
            <span>Данные графика</span>
          </button>
          <select
            aria-label="Тип графика"
            value={element.chartKind}
            onChange={(e) =>
              onChangeChartKind?.(e.target.value as ChartElement["chartKind"])
            }
            className="h-7 rounded-[4px] border border-hairline bg-chrome px-2 text-xs font-medium text-ink focus:outline-none cursor-pointer"
          >
            <option value="bar">Столбчатая</option>
            <option value="line">Линейная</option>
            <option value="area">Площадная</option>
            <option value="pie">Круговая</option>
            <option value="donut">Кольцевая</option>
          </select>
          <div className="h-4 w-px bg-hairline" />
        </>
      )}

      {element.type === "table" && (
        <>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onAddTableRow}
              className="inline-flex h-7 items-center gap-1 rounded-[4px] border border-hairline bg-chrome px-2 text-[11px] font-medium text-ink hover:bg-recess whitespace-nowrap cursor-pointer"
            >
              <Plus size={11} weight="bold" />
              <span>Строка</span>
            </button>
            <button
              type="button"
              disabled={element.rows.length <= 1}
              onClick={onRemoveTableRow}
              title="Удалить последнюю строку"
              aria-label="Удалить строку"
              className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] border border-hairline bg-chrome text-ink hover:bg-recess disabled:opacity-35 cursor-pointer"
            >
              <Minus size={11} weight="bold" />
            </button>
            <button
              type="button"
              onClick={onAddTableCol}
              className="inline-flex h-7 items-center gap-1 rounded-[4px] border border-hairline bg-chrome px-2 text-[11px] font-medium text-ink hover:bg-recess whitespace-nowrap cursor-pointer"
            >
              <Plus size={11} weight="bold" />
              <span>Колонка</span>
            </button>
            <button
              type="button"
              disabled={element.headers.length <= 1}
              onClick={onRemoveTableCol}
              title="Удалить последнюю колонку"
              aria-label="Удалить колонку"
              className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] border border-hairline bg-chrome text-ink hover:bg-recess disabled:opacity-35 cursor-pointer"
            >
              <Minus size={11} weight="bold" />
            </button>
          </div>
          <div className="h-4 w-px bg-hairline" />
        </>
      )}

      {element.type === "diagram" && (
        <>
          <button
            type="button"
            onClick={onEditDiagram}
            className="inline-flex h-7 items-center gap-1.5 rounded-[4px] bg-[var(--accent-primary)] px-2.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] whitespace-nowrap cursor-pointer"
          >
            <FlowArrow size={14} weight="bold" />
            <span>Настроить схему</span>
          </button>
          <div className="h-4 w-px bg-hairline" />
        </>
      )}

      {element.type === "image" && (
        <>
          <button
            type="button"
            onClick={onEditImage}
            className="inline-flex h-7 items-center gap-1.5 rounded-[4px] bg-[var(--accent-primary)] px-2.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] whitespace-nowrap cursor-pointer"
          >
            <ImageIcon size={14} weight="bold" />
            <span>Изображение</span>
          </button>
          <div className="h-4 w-px bg-hairline" />
        </>
      )}

      {element.type === "shape" && (
        <>
          <div className="flex items-center gap-1">
            {[
              { kind: "rect" as const, label: "Прям." },
              { kind: "roundRect" as const, label: "Скругл." },
              { kind: "ellipse" as const, label: "Круг" },
            ].map((item) => (
              <button
                key={item.kind}
                type="button"
                onClick={() => onUpdateShape?.({ shapeKind: item.kind })}
                className={cn(
                  "h-7 rounded-[4px] border px-2 text-[11px] font-medium cursor-pointer",
                  element.shapeKind === item.kind
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                    : "border-hairline bg-chrome text-ink"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            {[theme.palette.surface, theme.palette.accent, theme.palette.border].map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => onUpdateShape?.({ fillColor: hex })}
                aria-label={`Заливка ${hex}`}
                className="h-5 w-5 rounded-full border border-hairline cursor-pointer"
                style={{ backgroundColor: hex }}
              />
            ))}
            <input
              type="color"
              value={element.fillColor.startsWith("#") ? element.fillColor : "#ffffff"}
              onChange={(e) => onUpdateShape?.({ fillColor: e.target.value })}
              aria-label="Цвет заливки фигуры"
              className="h-6 w-6 cursor-pointer rounded border border-hairline bg-transparent p-0"
            />
          </div>
          <div className="h-4 w-px bg-hairline" />
        </>
      )}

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
