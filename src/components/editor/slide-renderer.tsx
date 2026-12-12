"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowsOutCardinal, Warning } from "@phosphor-icons/react";
import {
  ChartElement,
  DiagramElement,
  Slide,
  SlideElement,
  SlideLayoutId,
  TableElement,
  TextElement,
  ThemeDefinition,
} from "@/types/presentation";
import { ElementOverflowReport } from "@/lib/layout/overflow-engine";
import {
  formatListLines,
  formatTypography,
  stripNonBreakingSpaces,
} from "@/lib/layout/typography";
import { cn } from "@/lib/utils";

type ResizeHandle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

interface ElementBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ActivePointerOp {
  mode: "drag" | "resize";
  elementId: string;
  handle?: ResizeHandle;
  startClientX: number;
  startClientY: number;
  initialBounds: ElementBounds;
  moved: boolean;
}

interface SnapGuides {
  x: number | null;
  y: number | null;
}

interface SlideRendererProps {
  slide: Slide;
  theme: ThemeDefinition;
  scale?: number;
  interactive?: boolean;
  selectedElementId?: string | null;
  editingElementId?: string | null;
  overflowMap?: Record<string, ElementOverflowReport>;
  onSelectElement?: (elementId: string | null) => void;
  onStartEditText?: (elementId: string) => void;
  onChangeText?: (elementId: string, value: string) => void;
  onStopEditText?: () => void;
  onCommitBounds?: (elementId: string, bounds: ElementBounds) => void;
  onAutoFitOverflow?: (elementId: string, fitFontSize: number) => void;
  onSplitOverflow?: (
    elementId: string,
    keptText: string,
    overflowText: string
  ) => void;
  onApplySuggestedLayout?: (layoutId: SlideLayoutId) => void;
}

const SNAP_THRESHOLD = 7;

const HANDLE_CURSORS: Record<ResizeHandle, string> = {
  nw: "nwse-resize",
  n: "ns-resize",
  ne: "nesw-resize",
  e: "ew-resize",
  se: "nwse-resize",
  s: "ns-resize",
  sw: "nesw-resize",
  w: "ew-resize",
};

const HANDLE_POSITIONS: Record<ResizeHandle, string> = {
  nw: "-top-1.5 -left-1.5",
  n: "-top-1.5 left-1/2 -translate-x-1/2",
  ne: "-top-1.5 -right-1.5",
  e: "top-1/2 -right-1.5 -translate-y-1/2",
  se: "-bottom-1.5 -right-1.5",
  s: "-bottom-1.5 left-1/2 -translate-x-1/2",
  sw: "-bottom-1.5 -left-1.5",
  w: "top-1/2 -left-1.5 -translate-y-1/2",
};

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

function EditableTextBlock({
  element,
  theme,
  isEditing,
  onChangeText,
  onStopEdit,
}: {
  element: TextElement;
  theme: ThemeDefinition;
  isEditing: boolean;
  onChangeText?: (value: string) => void;
  onStopEdit?: () => void;
}) {
  const editRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isEditing || !editRef.current) return;
    const node = editRef.current;
    node.innerText = element.content;
    node.focus();

    // Place caret at the end on initial click
    try {
      const range = document.createRange();
      range.selectNodeContents(node);
      range.collapse(false);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    } catch {
      // Ignore selection API errors in headless/restricted DOM
    }
  }, [isEditing, element.id, element.content]);

  const commonStyle: React.CSSProperties = {
    fontFamily: element.style.fontFamily,
    fontSize: `${element.style.fontSize}px`,
    fontWeight: element.style.fontWeight,
    fontStyle: element.style.fontStyle,
    textDecoration: element.style.textDecoration,
    color: element.style.color,
    textAlign: element.style.textAlign,
    lineHeight: element.style.lineHeight,
    textTransform:
      element.role === "title" && theme.typography.titleTransform === "uppercase"
        ? "uppercase"
        : "none",
    wordBreak: "normal",
    overflowWrap: "break-word",
    textWrap: "pretty",
  };

  if (isEditing) {
    return (
      <div
        ref={editRef}
        contentEditable
        suppressContentEditableWarning
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            e.currentTarget.blur();
          }
        }}
        onBlur={(e) => {
          const clean = stripNonBreakingSpaces(e.currentTarget.innerText);
          onChangeText?.(clean);
          onStopEdit?.();
        }}
        className="h-full w-full overflow-auto whitespace-pre-wrap outline-none cursor-text select-text"
        style={commonStyle}
      />
    );
  }

  const listType = element.style.listType || "none";
  if (listType !== "none") {
    const lines = formatListLines(element.content, listType);
    const ListTag = listType === "numbered" ? "ol" : "ul";
    return (
      <ListTag
        className={cn(
          "h-full w-full overflow-hidden pl-7 space-y-1.5",
          listType === "numbered" ? "list-decimal" : "list-disc"
        )}
        style={commonStyle}
      >
        {lines.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ListTag>
    );
  }

  return (
    <div
      className="h-full w-full overflow-hidden whitespace-pre-wrap"
      style={commonStyle}
    >
      {formatTypography(element.content)}
    </div>
  );
}

function RenderElement({
  element,
  theme,
  isEditing,
  onChangeText,
  onStopEdit,
}: {
  element: SlideElement;
  theme: ThemeDefinition;
  isEditing: boolean;
  onChangeText?: (value: string) => void;
  onStopEdit?: () => void;
}) {
  if (element.type === "text") {
    return (
      <EditableTextBlock
        element={element}
        theme={theme}
        isEditing={isEditing}
        onChangeText={onChangeText}
        onStopEdit={onStopEdit}
      />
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
        draggable={false}
        className="h-full w-full pointer-events-none"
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

function computeSnapX(
  candidateX: number,
  width: number,
  others: SlideElement[]
): { x: number; guideX: number | null } {
  const targets = [64, 640, 1216];
  for (const el of others) {
    targets.push(el.x, el.x + el.width / 2, el.x + el.width);
  }

  const edges = [
    { offset: 0, val: candidateX },
    { offset: width / 2, val: candidateX + width / 2 },
    { offset: width, val: candidateX + width },
  ];

  let bestDelta = SNAP_THRESHOLD + 1;
  let bestX = candidateX;
  let guideX: number | null = null;

  for (const edge of edges) {
    for (const t of targets) {
      const delta = t - edge.val;
      if (Math.abs(delta) < Math.abs(bestDelta)) {
        bestDelta = delta;
        bestX = candidateX + delta;
        guideX = t;
      }
    }
  }

  if (Math.abs(bestDelta) <= SNAP_THRESHOLD) {
    return { x: Math.round(bestX), guideX };
  }
  return { x: Math.round(candidateX), guideX: null };
}

function computeSnapY(
  candidateY: number,
  height: number,
  others: SlideElement[]
): { y: number; guideY: number | null } {
  const targets = [56, 360, 664];
  for (const el of others) {
    targets.push(el.y, el.y + el.height / 2, el.y + el.height);
  }

  const edges = [
    { offset: 0, val: candidateY },
    { offset: height / 2, val: candidateY + height / 2 },
    { offset: height, val: candidateY + height },
  ];

  let bestDelta = SNAP_THRESHOLD + 1;
  let bestY = candidateY;
  let guideY: number | null = null;

  for (const edge of edges) {
    for (const t of targets) {
      const delta = t - edge.val;
      if (Math.abs(delta) < Math.abs(bestDelta)) {
        bestDelta = delta;
        bestY = candidateY + delta;
        guideY = t;
      }
    }
  }

  if (Math.abs(bestDelta) <= SNAP_THRESHOLD) {
    return { y: Math.round(bestY), guideY };
  }
  return { y: Math.round(candidateY), guideY: null };
}

export function SlideRenderer({
  slide,
  theme,
  scale = 1,
  interactive = false,
  selectedElementId,
  editingElementId,
  overflowMap,
  onSelectElement,
  onStartEditText,
  onChangeText,
  onStopEditText,
  onCommitBounds,
  onAutoFitOverflow,
  onSplitOverflow,
  onApplySuggestedLayout,
}: SlideRendererProps) {
  const [pointerOp, setPointerOp] = useState<ActivePointerOp | null>(null);
  const [draftBounds, setDraftBounds] = useState<{
    elementId: string;
    bounds: ElementBounds;
  } | null>(null);
  const [guides, setGuides] = useState<SnapGuides>({ x: null, y: null });

  const pointerOpRef = useRef<ActivePointerOp | null>(null);
  const draftBoundsRef = useRef<{ elementId: string; bounds: ElementBounds } | null>(null);

  useEffect(() => {
    if (!pointerOp) return;

    const handleMove = (e: PointerEvent) => {
      const op = pointerOpRef.current;
      if (!op) return;

      const rawDx = e.clientX - op.startClientX;
      const rawDy = e.clientY - op.startClientY;
      if (!op.moved && Math.hypot(rawDx, rawDy) < 4) return;
      op.moved = true;

      const dx = rawDx / Math.max(0.1, scale);
      const dy = rawDy / Math.max(0.1, scale);
      const init = op.initialBounds;

      if (op.mode === "drag") {
        const clampedX = Math.max(-40, Math.min(1280 - init.width + 40, init.x + dx));
        const clampedY = Math.max(-40, Math.min(720 - init.height + 40, init.y + dy));
        const others = slide.elements.filter((el) => el.id !== op.elementId);
        const sx = computeSnapX(clampedX, init.width, others);
        const sy = computeSnapY(clampedY, init.height, others);

        const nextBounds: ElementBounds = {
          x: sx.x,
          y: sy.y,
          width: init.width,
          height: init.height,
        };
        const nextDraft = { elementId: op.elementId, bounds: nextBounds };
        draftBoundsRef.current = nextDraft;
        setDraftBounds(nextDraft);
        setGuides({ x: sx.guideX, y: sy.guideY });
      } else if (op.mode === "resize" && op.handle) {
        let nx = init.x;
        let ny = init.y;
        let nw = init.width;
        let nh = init.height;
        const h = op.handle;
        const minW = 80;
        const minH = 36;

        if (h.includes("e")) {
          nw = Math.max(minW, Math.min(1280 - init.x, init.width + dx));
        }
        if (h.includes("s")) {
          nh = Math.max(minH, Math.min(720 - init.y, init.height + dy));
        }
        if (h.includes("w")) {
          const maxLeft = init.x + init.width - minW;
          nx = Math.max(0, Math.min(maxLeft, init.x + dx));
          nw = init.x + init.width - nx;
        }
        if (h.includes("n")) {
          const maxTop = init.y + init.height - minH;
          ny = Math.max(0, Math.min(maxTop, init.y + dy));
          nh = init.y + init.height - ny;
        }

        const nextDraft = {
          elementId: op.elementId,
          bounds: {
            x: Math.round(nx),
            y: Math.round(ny),
            width: Math.round(nw),
            height: Math.round(nh),
          },
        };
        draftBoundsRef.current = nextDraft;
        setDraftBounds(nextDraft);
        setGuides({ x: null, y: null });
      }
    };

    const handleUp = () => {
      const op = pointerOpRef.current;
      const draft = draftBoundsRef.current;

      if (op && op.moved && draft && draft.elementId === op.elementId) {
        onCommitBounds?.(op.elementId, draft.bounds);
      } else if (op && !op.moved && op.mode === "drag") {
        // Click without drag: select element and start inline text edit directly
        const clicked = slide.elements.find((el) => el.id === op.elementId);
        onSelectElement?.(op.elementId);
        if (clicked?.type === "text") {
          onStartEditText?.(op.elementId);
        }
      }

      pointerOpRef.current = null;
      draftBoundsRef.current = null;
      setPointerOp(null);
      setDraftBounds(null);
      setGuides({ x: null, y: null });
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
    };
  }, [pointerOp, scale, slide.elements, onCommitBounds, onSelectElement, onStartEditText]);

  const startOp = (
    e: React.PointerEvent,
    mode: "drag" | "resize",
    el: SlideElement,
    handle?: ResizeHandle
  ) => {
    if (!interactive || e.button !== 0) return;
    e.stopPropagation();
    const op: ActivePointerOp = {
      mode,
      elementId: el.id,
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialBounds: {
        x: el.x,
        y: el.y,
        width: el.width,
        height: el.height,
      },
      moved: false,
    };
    pointerOpRef.current = op;
    draftBoundsRef.current = null;
    setPointerOp(op);
  };

  return (
    <div
      className={cn(
        "relative h-[720px] w-[1280px] overflow-hidden",
        interactive ? "select-none" : "select-none"
      )}
      style={{ backgroundColor: slide.backgroundColor || theme.palette.background }}
      onPointerDown={(e) => {
        if (!interactive) return;
        if (e.target === e.currentTarget) {
          onSelectElement?.(null);
          onStopEditText?.();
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
          className="pointer-events-none absolute right-[80px] bottom-[34px] left-[80px] flex items-center justify-end border-t pt-2.5 text-[12px]"
          style={{
            borderColor: theme.palette.border,
            color: theme.palette.textSecondary,
            fontFamily: theme.typography.monoFontVar,
          }}
        >
          <span>{String(slide.index + 1).padStart(2, "0")}</span>
        </div>
      )}

      {/* Magnetic snap alignment guides */}
      {interactive && guides.x !== null && (
        <div
          className="pointer-events-none absolute top-0 bottom-0 z-50 w-px bg-[var(--accent-primary)]"
          style={{ left: `${guides.x}px` }}
        />
      )}
      {interactive && guides.y !== null && (
        <div
          className="pointer-events-none absolute right-0 left-0 z-50 h-px bg-[var(--accent-primary)]"
          style={{ top: `${guides.y}px` }}
        />
      )}

      {/* Slide elements */}
      {slide.elements.map((el) => {
        const isSelected = interactive && selectedElementId === el.id;
        const isEditing = interactive && editingElementId === el.id;
        const activeDraft =
          draftBounds && draftBounds.elementId === el.id ? draftBounds.bounds : null;
        const bounds = activeDraft || {
          x: el.x,
          y: el.y,
          width: el.width,
          height: el.height,
        };
        const overflow = interactive ? overflowMap?.[el.id] : undefined;

        return (
          <div
            key={el.id}
            data-element-id={el.id}
            onPointerDown={(e) => {
              if (!interactive || isEditing) return;
              startOp(e, "drag", el);
            }}
            onClick={(e) => {
              if (!interactive) return;
              e.stopPropagation();
            }}
            className={cn(
              "absolute",
              interactive && !isEditing && "cursor-move",
              interactive && !isSelected && "hover:ring-1 hover:ring-[var(--accent-primary)]/45",
              isSelected && "ring-2 ring-[var(--accent-primary)]",
              overflow && !isSelected && "ring-1 ring-[var(--status-warning)]"
            )}
            style={{
              left: `${bounds.x}px`,
              top: `${bounds.y}px`,
              width: `${bounds.width}px`,
              height: `${bounds.height}px`,
              zIndex: isSelected ? Math.max(el.zIndex, 30) : el.zIndex,
            }}
          >
            {/* Dedicated drag handle for active editing text block */}
            {isSelected && el.type === "text" && (
              <div
                onPointerDown={(e) => startOp(e, "drag", el)}
                title="Перетащить блок"
                className="absolute -top-7 left-0 z-40 inline-flex h-6 items-center gap-1 rounded-[4px] bg-[var(--accent-primary)] px-2 text-[11px] font-medium text-white cursor-grab active:cursor-grabbing shadow-sm"
              >
                <ArrowsOutCardinal size={12} weight="bold" />
                <span>Переместить</span>
              </div>
            )}

            {/* Live coordinates pill during drag/resize */}
            {activeDraft && (
              <div className="pointer-events-none absolute -top-7 right-0 z-40 rounded-[4px] bg-[#141413] px-2 py-0.5 font-mono text-[11px] text-white">
                {bounds.x}, {bounds.y} · {bounds.width}×{bounds.height}
              </div>
            )}

            <RenderElement
              element={el}
              theme={theme}
              isEditing={isEditing}
              onChangeText={
                interactive && el.type === "text"
                  ? (val) => onChangeText?.(el.id, val)
                  : undefined
              }
              onStopEdit={onStopEditText}
            />

            {/* 8-point resize handles */}
            {isSelected &&
              !isEditing &&
              (Object.keys(HANDLE_POSITIONS) as ResizeHandle[]).map((handle) => (
                <button
                  key={handle}
                  type="button"
                  aria-label={`Изменить размер (${handle})`}
                  onPointerDown={(e) => startOp(e, "resize", el, handle)}
                  style={{ cursor: HANDLE_CURSORS[handle] }}
                  className={cn(
                    "absolute z-40 h-3 w-3 rounded-[2px] border border-[var(--accent-primary)] bg-white shadow-xs",
                    HANDLE_POSITIONS[handle]
                  )}
                />
              ))}

            {/* Overflow helper overlay */}
            {overflow && !activeDraft && !isEditing && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 -bottom-9 left-0 z-40 flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[var(--status-warning)] bg-[#FFFBEB] px-2.5 py-1 text-[11px] text-[#78350F] shadow-sm dark:bg-[#2A2111] dark:text-[#FDE68A]"
              >
                <span className="inline-flex items-center gap-1 font-medium">
                  <Warning size={13} weight="bold" />
                  <span>Текст выходит за границы (+{overflow.overflowPx}px)</span>
                </span>
                <div className="flex items-center gap-1.5">
                  {overflow.fitFontSize && onAutoFitOverflow && (
                    <button
                      type="button"
                      onClick={() => onAutoFitOverflow(el.id, overflow.fitFontSize!)}
                      className="rounded-[4px] bg-[#B45309] px-2 py-0.5 font-medium text-white hover:bg-[#92400E] cursor-pointer"
                    >
                      Шрифт {overflow.fitFontSize}px
                    </button>
                  )}
                  {overflow.suggestedLayoutId && onApplySuggestedLayout && (
                    <button
                      type="button"
                      onClick={() => onApplySuggestedLayout(overflow.suggestedLayoutId!)}
                      className="rounded-[4px] border border-[#B45309]/40 bg-white/80 px-2 py-0.5 font-medium text-[#78350F] hover:bg-white cursor-pointer"
                    >
                      Сменить макет
                    </button>
                  )}
                  {overflow.splitPreview && onSplitOverflow && (
                    <button
                      type="button"
                      onClick={() =>
                        onSplitOverflow(
                          el.id,
                          overflow.splitPreview!.keptText,
                          overflow.splitPreview!.overflowText
                        )
                      }
                      className="rounded-[4px] border border-[#B45309]/40 bg-white/80 px-2 py-0.5 font-medium text-[#78350F] hover:bg-white cursor-pointer"
                    >
                      На новый слайд
                    </button>
                  )}
                </div>
              </div>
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
