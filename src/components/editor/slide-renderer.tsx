"use client";

import React from "react";
import {
  ChartElement,
  DiagramElement,
  Slide,
  SlideElement,
  TableElement,
  TextElement,
  ThemeDefinition,
} from "@/types/presentation";
import { cn } from "@/lib/utils";

interface SlideRendererProps {
  slide: Slide;
  theme: ThemeDefinition;
  interactive?: boolean;
  selectedElementId?: string | null;
  editingElementId?: string | null;
  onSelectElement?: (elementId: string | null) => void;
  onStartEditText?: (elementId: string) => void;
  onChangeText?: (elementId: string, value: string) => void;
  onStopEditText?: () => void;
}

function SlideChart({
  element,
  theme,
}: {
  element: ChartElement;
  theme: ThemeDefinition;
}) {
  const colors = theme.palette.chartColors;
  const series = element.series[0] ? element.series : [{ name: "Данные", values: [10, 20, 30] }];
  const allValues = series.flatMap((s) => s.values);
  const maxVal = Math.max(1, ...allValues);

  if (element.chartKind === "pie" || element.chartKind === "donut") {
    const vals = series[0].values;
    const total = Math.max(1, vals.reduce((a, b) => a + b, 0));
    const cx = 135;
    const cy = 120;
    const r = 92;
    let currentAngle = -Math.PI / 2;

    const slices = vals.map((v, idx) => {
      const sliceAngle = (v / total) * Math.PI * 2;
      const startAngle = currentAngle;
      const endAngle = currentAngle + sliceAngle;
      currentAngle = endAngle;
      const x1 = cx + r * Math.cos(startAngle);
      const y1 = cy + r * Math.sin(startAngle);
      const x2 = cx + r * Math.cos(endAngle);
      const y2 = cy + r * Math.sin(endAngle);
      const largeArc = sliceAngle > Math.PI ? 1 : 0;
      const d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
      return {
        d,
        color: colors[idx % colors.length],
        label: element.categories[idx] || `#${idx + 1}`,
        pct: Math.round((v / total) * 100),
      };
    });

    return (
      <div
        className="flex h-full w-full flex-col justify-between p-5"
        style={{
          backgroundColor: theme.palette.surface,
          borderRadius: theme.geometry.cardRadius,
          border: `${theme.geometry.cardBorderWidth}px solid ${theme.palette.border}`,
        }}
      >
        <div
          className="text-[18px] font-semibold"
          style={{ fontFamily: theme.typography.displayFontVar, color: theme.palette.textPrimary }}
        >
          {element.title}
        </div>
        <div className="flex flex-1 items-center gap-6">
          <svg viewBox="0 0 270 240" className="h-full max-h-[260px] w-[260px] shrink-0">
            {slices.map((s, idx) => (
              <path key={idx} d={s.d} fill={s.color} />
            ))}
            {element.chartKind === "donut" && (
              <circle cx={cx} cy={cy} r={48} fill={theme.palette.surface} />
            )}
          </svg>
          {element.showLegend && (
            <div className="flex flex-1 flex-col gap-2.5">
              {slices.map((s, idx) => (
                <div key={idx} className="flex items-center justify-between text-[15px]">
                  <span className="flex items-center gap-2" style={{ color: theme.palette.textPrimary }}>
                    <span
                      className="inline-block h-3 w-3 rounded-[2px]"
                      style={{ backgroundColor: s.color }}
                    />
                    <span style={{ fontFamily: theme.typography.bodyFontVar }}>{s.label}</span>
                  </span>
                  <span
                    className="font-mono text-[14px]"
                    style={{ color: theme.palette.textSecondary }}
                  >
                    {s.pct}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Bar / Line / Area
  const chartW = 500;
  const chartH = 220;
  const padL = 36;
  const padB = 34;
  const plotW = chartW - padL - 16;
  const plotH = chartH - padB - 22;
  const cats = element.categories;

  return (
    <div
      className="flex h-full w-full flex-col justify-between p-5"
      style={{
        backgroundColor: theme.palette.surface,
        borderRadius: theme.geometry.cardRadius,
        border: `${theme.geometry.cardBorderWidth}px solid ${theme.palette.border}`,
      }}
    >
      <div className="flex items-center justify-between gap-4">
        <div
          className="text-[18px] font-semibold"
          style={{ fontFamily: theme.typography.displayFontVar, color: theme.palette.textPrimary }}
        >
          {element.title}
        </div>
        {element.showLegend && (
          <div className="flex items-center gap-3 text-[13px]">
            {series.map((s, idx) => (
              <span
                key={s.name}
                className="inline-flex items-center gap-1.5"
                style={{ color: theme.palette.textSecondary }}
              >
                <span
                  className="inline-block h-2.5 w-2.5 rounded-[2px]"
                  style={{ backgroundColor: s.color || colors[idx % colors.length] }}
                />
                {s.name}
              </span>
            ))}
          </div>
        )}
      </div>

      <svg viewBox={`0 0 ${chartW} ${chartH}`} className="mt-2 h-full w-full">
        {[0, 0.25, 0.5, 0.75, 1].map((step) => {
          const y = 22 + plotH * (1 - step);
          return (
            <g key={step}>
              <line
                x1={padL}
                y1={y}
                x2={chartW - 16}
                y2={y}
                stroke={theme.palette.border}
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill={theme.palette.textSecondary}
                fontFamily="monospace"
              >
                {Math.round(maxVal * step)}
              </text>
            </g>
          );
        })}

        {element.chartKind === "line" || element.chartKind === "area" ? (
          series.map((s, sIdx) => {
            const color = s.color || colors[sIdx % colors.length];
            const pts = cats.map((_, cIdx) => {
              const val = s.values[cIdx] ?? 0;
              const x = padL + (cIdx / Math.max(1, cats.length - 1)) * plotW;
              const y = 22 + plotH - (val / maxVal) * plotH;
              return { x, y, val };
            });
            const poly = pts.map((p) => `${p.x},${p.y}`).join(" ");
            return (
              <g key={sIdx}>
                {element.chartKind === "area" && pts.length > 1 && (
                  <polygon
                    points={`${pts[0].x},${22 + plotH} ${poly} ${pts[pts.length - 1].x},${22 + plotH}`}
                    fill={color}
                    fillOpacity="0.16"
                  />
                )}
                <polyline fill="none" stroke={color} strokeWidth="3" points={poly} />
                {pts.map((p, idx) => (
                  <circle key={idx} cx={p.x} cy={p.y} r="4.5" fill={color} />
                ))}
              </g>
            );
          })
        ) : (
          cats.map((_, cIdx) => {
            const groupW = plotW / Math.max(1, cats.length);
            const barGap = 4;
            const barW = Math.max(10, (groupW - 18 - barGap * (series.length - 1)) / series.length);
            const groupX = padL + cIdx * groupW + 9;
            return (
              <g key={cIdx}>
                {series.map((s, sIdx) => {
                  const val = s.values[cIdx] ?? 0;
                  const h = (val / maxVal) * plotH;
                  const x = groupX + sIdx * (barW + barGap);
                  const y = 22 + plotH - h;
                  const color = s.color || colors[sIdx % colors.length];
                  return (
                    <g key={sIdx}>
                      <rect
                        x={x}
                        y={y}
                        width={barW}
                        height={h}
                        rx={Math.min(4, theme.geometry.cardRadius)}
                        fill={color}
                      />
                      {element.showValues && (
                        <text
                          x={x + barW / 2}
                          y={y - 6}
                          textAnchor="middle"
                          fontSize="11"
                          fill={theme.palette.textPrimary}
                          fontFamily="monospace"
                        >
                          {val}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })
        )}

        {cats.map((cat, idx) => {
          const groupW = plotW / Math.max(1, cats.length);
          const x =
            element.chartKind === "line" || element.chartKind === "area"
              ? padL + (idx / Math.max(1, cats.length - 1)) * plotW
              : padL + idx * groupW + groupW / 2;
          return (
            <text
              key={idx}
              x={x}
              y={chartH - 10}
              textAnchor="middle"
              fontSize="12"
              fill={theme.palette.textSecondary}
            >
              {cat}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

function SlideTable({
  element,
  theme,
}: {
  element: TableElement;
  theme: ThemeDefinition;
}) {
  return (
    <div
      className="h-full w-full overflow-hidden"
      style={{
        backgroundColor: theme.palette.surface,
        borderRadius: theme.geometry.cardRadius,
        border: `${theme.geometry.cardBorderWidth}px solid ${theme.palette.border}`,
        fontFamily: theme.typography.bodyFontVar,
      }}
    >
      <table className="h-full w-full border-collapse text-left text-[17px]">
        <thead>
          <tr
            style={{
              backgroundColor: element.headerBgColor || theme.palette.accent,
              color: element.headerTextColor || theme.palette.accentContrast,
            }}
          >
            {element.headers.map((h, idx) => (
              <th
                key={idx}
                className="px-4 py-3 font-semibold"
                style={{ fontFamily: theme.typography.displayFontVar }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {element.rows.map((row, rIdx) => (
            <tr
              key={rIdx}
              style={{
                borderTop: `1px solid ${theme.palette.border}`,
                color: theme.palette.textPrimary,
              }}
            >
              {row.map((cell, cIdx) => (
                <td key={cIdx} className="px-4 py-3">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SlideDiagram({
  element,
  theme,
}: {
  element: DiagramElement;
  theme: ThemeDefinition;
}) {
  return (
    <div className="grid h-full w-full grid-cols-3 items-stretch gap-5">
      {element.nodes.map((node, idx) => (
        <div
          key={node.id}
          className="relative flex flex-col justify-between p-6"
          style={{
            backgroundColor: theme.palette.surface,
            borderRadius: theme.geometry.cardRadius,
            border: `${theme.geometry.cardBorderWidth}px solid ${theme.palette.border}`,
          }}
        >
          <div className="flex items-center justify-between">
            <span
              className="font-mono text-[14px] font-semibold"
              style={{ color: theme.palette.accent }}
            >
              0{idx + 1}
            </span>
            {idx < element.nodes.length - 1 && (
              <span
                className="text-[14px]"
                style={{ color: theme.palette.textSecondary }}
              >
                →
              </span>
            )}
          </div>
          <div className="mt-4">
            <div
              className="text-[24px] font-bold leading-tight"
              style={{
                fontFamily: theme.typography.displayFontVar,
                color: theme.palette.textPrimary,
              }}
            >
              {node.title}
            </div>
            {node.subtitle && (
              <p
                className="mt-3 text-[17px] leading-snug"
                style={{
                  fontFamily: theme.typography.bodyFontVar,
                  color: theme.palette.textSecondary,
                }}
              >
                {node.subtitle}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function RenderElement({
  element,
  theme,
  isEditing,
  onStartEdit,
  onChangeText,
  onStopEdit,
}: {
  element: SlideElement;
  theme: ThemeDefinition;
  isEditing: boolean;
  onStartEdit?: () => void;
  onChangeText?: (value: string) => void;
  onStopEdit?: () => void;
}) {
  if (element.type === "text") {
    const t = element as TextElement;
    return (
      <div
        onDoubleClick={(e) => {
          if (!onStartEdit) return;
          e.stopPropagation();
          onStartEdit();
        }}
        className="h-full w-full overflow-hidden whitespace-pre-wrap break-words outline-none"
        style={{
          fontFamily: t.style.fontFamily,
          fontSize: `${t.style.fontSize}px`,
          fontWeight: t.style.fontWeight,
          fontStyle: t.style.fontStyle,
          textDecoration: t.style.textDecoration,
          color: t.style.color,
          textAlign: t.style.textAlign,
          lineHeight: t.style.lineHeight,
          textTransform:
            t.role === "title" && theme.typography.titleTransform === "uppercase"
              ? "uppercase"
              : "none",
        }}
        contentEditable={isEditing}
        suppressContentEditableWarning
        onBlur={(e) => {
          if (isEditing && onChangeText) {
            onChangeText(e.currentTarget.innerText);
          }
          onStopEdit?.();
        }}
      >
        {t.content}
      </div>
    );
  }

  if (element.type === "chart") {
    return <SlideChart element={element} theme={theme} />;
  }

  if (element.type === "table") {
    return <SlideTable element={element} theme={theme} />;
  }

  if (element.type === "diagram") {
    return <SlideDiagram element={element} theme={theme} />;
  }

  if (element.type === "image") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={element.src}
        alt={element.alt}
        className="h-full w-full"
        style={{
          objectFit: element.objectFit,
          borderRadius: element.borderRadius ?? theme.geometry.cardRadius,
        }}
      />
    );
  }

  if (element.type === "shape") {
    return (
      <div
        className="h-full w-full"
        style={{
          backgroundColor: element.fillColor,
          border: element.strokeColor
            ? `${element.strokeWidth || 1}px solid ${element.strokeColor}`
            : undefined,
          borderRadius:
            element.shapeKind === "ellipse"
              ? "9999px"
              : element.shapeKind === "roundRect"
                ? theme.geometry.cardRadius
                : 0,
          opacity: element.opacity ?? 1,
        }}
      />
    );
  }

  return null;
}

export function SlideRenderer({
  slide,
  theme,
  interactive = false,
  selectedElementId,
  editingElementId,
  onSelectElement,
  onStartEditText,
  onChangeText,
  onStopEditText,
}: SlideRendererProps) {
  return (
    <div
      className="relative h-[720px] w-[1280px] overflow-hidden select-none"
      style={{ backgroundColor: slide.backgroundColor || theme.palette.background }}
      onClick={(e) => {
        if (!interactive) return;
        if (e.target === e.currentTarget) {
          onSelectElement?.(null);
        }
      }}
    >
      {/* Theme structural accent */}
      {theme.geometry.accentBarPosition === "top" && (
        <div
          className="pointer-events-none absolute top-0 right-0 left-0 h-[5px]"
          style={{ backgroundColor: theme.palette.accent }}
        />
      )}
      {theme.geometry.accentBarPosition === "left" && (
        <div
          className="pointer-events-none absolute top-0 bottom-0 left-0 w-[6px]"
          style={{ backgroundColor: theme.palette.accent }}
        />
      )}
      {theme.geometry.gridStyle === "ruled" && (
        <div
          className="pointer-events-none absolute right-[80px] bottom-[34px] left-[80px] flex items-center justify-between border-t pt-2.5 text-[12px]"
          style={{
            borderColor: theme.palette.border,
            color: theme.palette.textSecondary,
            fontFamily: theme.typography.monoFontVar,
          }}
        >
          <span>FORMA STUDIO</span>
          <span>{String(slide.index + 1).padStart(2, "0")}</span>
        </div>
      )}

      {/* Slide elements */}
      {slide.elements.map((el) => {
        const isSelected = interactive && selectedElementId === el.id;
        const isEditing = interactive && editingElementId === el.id;

        return (
          <div
            key={el.id}
            onClick={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              onSelectElement?.(el.id);
            }}
            className={cn(
              "absolute transition-shadow",
              interactive && "cursor-pointer",
              interactive && !isSelected && "hover:ring-1 hover:ring-[var(--accent-primary)]/40",
              isSelected && "ring-2 ring-[var(--accent-primary)]"
            )}
            style={{
              left: `${el.x}px`,
              top: `${el.y}px`,
              width: `${el.width}px`,
              height: `${el.height}px`,
              zIndex: el.zIndex,
            }}
          >
            <RenderElement
              element={el}
              theme={theme}
              isEditing={isEditing}
              onStartEdit={
                interactive && el.type === "text"
                  ? () => onStartEditText?.(el.id)
                  : undefined
              }
              onChangeText={
                interactive && el.type === "text"
                  ? (val) => onChangeText?.(el.id, val)
                  : undefined
              }
              onStopEdit={onStopEditText}
            />

            {isSelected && !isEditing && (
              <>
                <span className="pointer-events-none absolute -top-1.5 -left-1.5 h-3 w-3 rounded-[2px] border border-[var(--accent-primary)] bg-white" />
                <span className="pointer-events-none absolute -top-1.5 -right-1.5 h-3 w-3 rounded-[2px] border border-[var(--accent-primary)] bg-white" />
                <span className="pointer-events-none absolute -bottom-1.5 -left-1.5 h-3 w-3 rounded-[2px] border border-[var(--accent-primary)] bg-white" />
                <span className="pointer-events-none absolute -bottom-1.5 -right-1.5 h-3 w-3 rounded-[2px] border border-[var(--accent-primary)] bg-white" />
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function ScaledSlidePreview({
  slide,
  theme,
  className,
}: {
  slide: Slide;
  theme: ThemeDefinition;
  className?: string;
}) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [scale, setScale] = React.useState(0.24);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth > 0) {
        setScale(el.clientWidth / 1280);
      }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className={cn("relative aspect-video w-full overflow-hidden", className)}
    >
      <div
        className="pointer-events-none origin-top-left"
        style={{
          width: 1280,
          height: 720,
          transform: `scale(${scale})`,
        }}
      >
        <SlideRenderer slide={slide} theme={theme} />
      </div>
    </div>
  );
}
