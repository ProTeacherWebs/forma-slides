"use client";

import { useState } from "react";
import { ChartElement, ThemeDefinition } from "@/types/presentation";

interface TooltipInfo {
  label: string;
  seriesName: string;
  value: number;
  color: string;
}

export function SlideChart({
  element,
  theme,
  interactive = false,
}: {
  element: ChartElement;
  theme: ThemeDefinition;
  interactive?: boolean;
}) {
  const [hoverInfo, setHoverInfo] = useState<TooltipInfo | null>(null);
  const colors = theme.palette.chartColors;
  const series =
    element.series.length > 0
      ? element.series
      : [{ name: "Данные", values: [10, 20, 30] }];
  const allValues = series.flatMap((s) => s.values);
  const maxVal = Math.max(1, ...allValues);

  if (element.chartKind === "pie" || element.chartKind === "donut") {
    const vals = series[0].values;
    const total = vals.reduce((a, b) => a + Math.max(0, b), 0);
    const safeTotal = total > 0 ? total : 1;
    const cx = 135;
    const cy = 120;
    const r = 92;
    let currentAngle = -Math.PI / 2;

    const slices = vals.map((rawVal, idx) => {
      const v = Math.max(0, rawVal);
      const frac = v / safeTotal;
      const sliceAngle = frac * Math.PI * 2;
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
        isFullCircle: frac >= 0.9999,
        color: colors[idx % colors.length],
        label: element.categories[idx] || `#${idx + 1}`,
        value: rawVal,
        pct: Math.round(frac * 100),
      };
    });

    return (
      <div
        className="relative flex h-full w-full flex-col justify-between p-5"
        style={{
          backgroundColor: theme.palette.surface,
          borderRadius: theme.geometry.cardRadius,
          border: `${theme.geometry.cardBorderWidth}px solid ${theme.palette.border}`,
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <div
            className="text-[18px] font-semibold"
            style={{
              fontFamily: theme.typography.displayFontVar,
              color: theme.palette.textPrimary,
            }}
          >
            {element.title}
          </div>
          {hoverInfo && (
            <div
              className="rounded-[4px] border px-2 py-0.5 font-mono text-[12px]"
              style={{
                backgroundColor: theme.palette.background,
                borderColor: theme.palette.border,
                color: theme.palette.textPrimary,
              }}
            >
              {hoverInfo.label}: {hoverInfo.value}
            </div>
          )}
        </div>

        <div className="flex flex-1 items-center gap-6 min-h-0">
          <svg viewBox="0 0 270 240" className="h-full max-h-[260px] w-[260px] shrink-0">
            {slices.map((s, idx) =>
              s.isFullCircle ? (
                <circle
                  key={idx}
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill={s.color}
                  onMouseEnter={() =>
                    interactive &&
                    setHoverInfo({
                      label: s.label,
                      seriesName: series[0].name,
                      value: s.value,
                      color: s.color,
                    })
                  }
                  onMouseLeave={() => interactive && setHoverInfo(null)}
                />
              ) : (
                <path
                  key={idx}
                  d={s.d}
                  fill={s.color}
                  className={interactive ? "transition-opacity hover:opacity-85" : undefined}
                  onMouseEnter={() =>
                    interactive &&
                    setHoverInfo({
                      label: s.label,
                      seriesName: series[0].name,
                      value: s.value,
                      color: s.color,
                    })
                  }
                  onMouseLeave={() => interactive && setHoverInfo(null)}
                />
              )
            )}
            {element.chartKind === "donut" && (
              <circle cx={cx} cy={cy} r={48} fill={theme.palette.surface} />
            )}
          </svg>
          {element.showLegend && (
            <div className="flex flex-1 flex-col gap-2.5 overflow-hidden">
              {slices.map((s, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 text-[15px]">
                  <span
                    className="flex items-center gap-2 min-w-0"
                    style={{ color: theme.palette.textPrimary }}
                  >
                    <span
                      className="inline-block h-3 w-3 shrink-0 rounded-[2px]"
                      style={{ backgroundColor: s.color }}
                    />
                    <span
                      className="truncate"
                      style={{ fontFamily: theme.typography.bodyFontVar }}
                    >
                      {s.label}
                    </span>
                  </span>
                  <span
                    className="font-mono text-[14px] shrink-0"
                    style={{ color: theme.palette.textSecondary }}
                  >
                    {element.showValues ? `${s.value} (${s.pct}%)` : `${s.pct}%`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  const chartW = 520;
  const chartH = 230;
  const padL = 40;
  const padB = 34;
  const plotW = chartW - padL - 16;
  const plotH = chartH - padB - 24;
  const cats = element.categories;

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between p-5"
      style={{
        backgroundColor: theme.palette.surface,
        borderRadius: theme.geometry.cardRadius,
        border: `${theme.geometry.cardBorderWidth}px solid ${theme.palette.border}`,
      }}
    >
      <div className="flex items-center justify-between gap-4">
        <div
          className="text-[18px] font-semibold truncate"
          style={{
            fontFamily: theme.typography.displayFontVar,
            color: theme.palette.textPrimary,
          }}
        >
          {element.title}
        </div>
        <div className="flex items-center gap-3">
          {hoverInfo && (
            <div
              className="rounded-[4px] border px-2 py-0.5 font-mono text-[11px]"
              style={{
                backgroundColor: theme.palette.background,
                borderColor: theme.palette.border,
                color: theme.palette.textPrimary,
              }}
            >
              {hoverInfo.label} · {hoverInfo.seriesName}: {hoverInfo.value}
            </div>
          )}
          {element.showLegend && (
            <div className="flex items-center gap-3 text-[13px]">
              {series.map((s, idx) => (
                <span
                  key={`${s.name}-${idx}`}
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
      </div>

      <svg viewBox={`0 0 ${chartW} ${chartH}`} className="mt-2 h-full w-full">
        {[0, 0.25, 0.5, 0.75, 1].map((step) => {
          const y = 24 + plotH * (1 - step);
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
            const pts = cats.map((cat, cIdx) => {
              const val = s.values[cIdx] ?? 0;
              const x =
                cats.length === 1
                  ? padL + plotW / 2
                  : padL + (cIdx / Math.max(1, cats.length - 1)) * plotW;
              const y = 24 + plotH - (Math.max(0, val) / maxVal) * plotH;
              return { x, y, val, cat };
            });
            const poly = pts.map((p) => `${p.x},${p.y}`).join(" ");
            return (
              <g key={sIdx}>
                {element.chartKind === "area" && pts.length > 1 && (
                  <polygon
                    points={`${pts[0].x},${24 + plotH} ${poly} ${pts[pts.length - 1].x},${24 + plotH}`}
                    fill={color}
                    fillOpacity="0.16"
                  />
                )}
                {pts.length > 1 && (
                  <polyline fill="none" stroke={color} strokeWidth="3" points={poly} />
                )}
                {pts.map((p, idx) => (
                  <g key={idx}>
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="5"
                      fill={color}
                      onMouseEnter={() =>
                        interactive &&
                        setHoverInfo({
                          label: p.cat,
                          seriesName: s.name,
                          value: p.val,
                          color,
                        })
                      }
                      onMouseLeave={() => interactive && setHoverInfo(null)}
                    />
                    {element.showValues && (
                      <text
                        x={p.x}
                        y={p.y - 10}
                        textAnchor="middle"
                        fontSize="11"
                        fill={theme.palette.textPrimary}
                        fontFamily="monospace"
                      >
                        {p.val}
                      </text>
                    )}
                  </g>
                ))}
              </g>
            );
          })
        ) : (
          cats.map((cat, cIdx) => {
            const groupW = plotW / Math.max(1, cats.length);
            const barGap = 4;
            const barW = Math.max(
              10,
              Math.min(
                64,
                (groupW - 18 - barGap * (series.length - 1)) / series.length
              )
            );
            const totalBarsW = series.length * barW + (series.length - 1) * barGap;
            const groupX = padL + cIdx * groupW + (groupW - totalBarsW) / 2;

            return (
              <g key={cIdx}>
                {series.map((s, sIdx) => {
                  const val = s.values[cIdx] ?? 0;
                  const h = (Math.max(0, val) / maxVal) * plotH;
                  const x = groupX + sIdx * (barW + barGap);
                  const y = 24 + plotH - h;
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
                        onMouseEnter={() =>
                          interactive &&
                          setHoverInfo({
                            label: cat,
                            seriesName: s.name,
                            value: val,
                            color,
                          })
                        }
                        onMouseLeave={() => interactive && setHoverInfo(null)}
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
              ? cats.length === 1
                ? padL + plotW / 2
                : padL + (idx / Math.max(1, cats.length - 1)) * plotW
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
