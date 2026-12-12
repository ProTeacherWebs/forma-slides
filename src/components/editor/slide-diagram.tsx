"use client";

import { DiagramElement, ThemeDefinition } from "@/types/presentation";

export function SlideDiagram({
  element,
  theme,
}: {
  element: DiagramElement;
  theme: ThemeDefinition;
}) {
  const nodes = element.nodes;

  if (element.variant === "hierarchy" && nodes.length >= 2) {
    const root = nodes[0];
    const children = nodes.slice(1);
    const colsClass =
      children.length <= 2
        ? "grid-cols-2"
        : children.length === 3
          ? "grid-cols-3"
          : "grid-cols-4";

    return (
      <div className="flex h-full w-full flex-col justify-between gap-4">
        <div className="flex justify-center">
          <div
            className="w-[46%] px-5 py-4 text-center"
            style={{
              backgroundColor: theme.palette.accent,
              color: theme.palette.accentContrast,
              borderRadius: theme.geometry.cardRadius,
            }}
          >
            <div
              className="text-[20px] font-bold leading-tight"
              style={{ fontFamily: theme.typography.displayFontVar }}
            >
              {root.title}
            </div>
            {root.subtitle && (
              <p
                className="mt-1 text-[14px] opacity-90"
                style={{ fontFamily: theme.typography.bodyFontVar }}
              >
                {root.subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Connector lines */}
        <svg viewBox="0 0 1000 32" className="h-6 w-full shrink-0" preserveAspectRatio="none">
          <line
            x1="500"
            y1="0"
            x2="500"
            y2="16"
            stroke={theme.palette.border}
            strokeWidth="2"
          />
          {children.length > 1 && (
            <line
              x1={1000 / (children.length * 2)}
              y1="16"
              x2={1000 - 1000 / (children.length * 2)}
              y2="16"
              stroke={theme.palette.border}
              strokeWidth="2"
            />
          )}
          {children.map((_, idx) => {
            const x = ((idx + 0.5) / children.length) * 1000;
            return (
              <line
                key={idx}
                x1={x}
                y1="16"
                x2={x}
                y2="32"
                stroke={theme.palette.border}
                strokeWidth="2"
              />
            );
          })}
        </svg>

        <div className={`grid flex-1 gap-4 ${colsClass}`}>
          {children.map((child, idx) => (
            <div
              key={child.id}
              className="flex flex-col justify-between p-4"
              style={{
                backgroundColor: theme.palette.surface,
                borderRadius: theme.geometry.cardRadius,
                border: `${theme.geometry.cardBorderWidth}px solid ${theme.palette.border}`,
              }}
            >
              <span
                className="font-mono text-[12px] font-semibold"
                style={{ color: theme.palette.accent }}
              >
                0{idx + 1}
              </span>
              <div className="mt-2">
                <div
                  className="text-[18px] font-bold leading-snug"
                  style={{
                    fontFamily: theme.typography.displayFontVar,
                    color: theme.palette.textPrimary,
                  }}
                >
                  {child.title}
                </div>
                {child.subtitle && (
                  <p
                    className="mt-1.5 text-[14px] leading-snug"
                    style={{
                      fontFamily: theme.typography.bodyFontVar,
                      color: theme.palette.textSecondary,
                    }}
                  >
                    {child.subtitle}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (element.variant === "cycle") {
    const colsClass =
      nodes.length <= 2
        ? "grid-cols-2"
        : nodes.length === 4
          ? "grid-cols-2"
          : "grid-cols-3";

    return (
      <div className={`grid h-full w-full gap-4 ${colsClass}`}>
        {nodes.map((node, idx) => {
          const nextNum = idx === nodes.length - 1 ? 1 : idx + 2;
          return (
            <div
              key={node.id}
              className="flex flex-col justify-between p-5"
              style={{
                backgroundColor: theme.palette.surface,
                borderRadius: theme.geometry.cardRadius,
                border: `${theme.geometry.cardBorderWidth}px solid ${theme.palette.border}`,
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full font-mono text-[13px] font-bold"
                  style={{
                    backgroundColor: theme.palette.accent,
                    color: theme.palette.accentContrast,
                  }}
                >
                  {idx + 1}
                </span>
                <span
                  className="font-mono text-[12px]"
                  style={{ color: theme.palette.textSecondary }}
                >
                  → 0{nextNum}
                </span>
              </div>
              <div className="mt-3">
                <div
                  className="text-[20px] font-bold leading-tight"
                  style={{
                    fontFamily: theme.typography.displayFontVar,
                    color: theme.palette.textPrimary,
                  }}
                >
                  {node.title}
                </div>
                {node.subtitle && (
                  <p
                    className="mt-2 text-[15px] leading-snug"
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
          );
        })}
      </div>
    );
  }

  // Default: process_steps
  const gridCols =
    nodes.length <= 2
      ? "grid-cols-2"
      : nodes.length === 3
        ? "grid-cols-3"
        : nodes.length === 4
          ? "grid-cols-4"
          : "grid-cols-3";

  return (
    <div className={`grid h-full w-full items-stretch gap-4 ${gridCols}`}>
      {nodes.map((node, idx) => (
        <div
          key={node.id}
          className="relative flex flex-col justify-between p-5"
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
              {String(idx + 1).padStart(2, "0")}
            </span>
            {idx < nodes.length - 1 && (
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
              className="text-[22px] font-bold leading-tight"
              style={{
                fontFamily: theme.typography.displayFontVar,
                color: theme.palette.textPrimary,
              }}
            >
              {node.title}
            </div>
            {node.subtitle && (
              <p
                className="mt-2.5 text-[16px] leading-snug"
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
