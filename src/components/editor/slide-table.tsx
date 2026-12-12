"use client";

import { TableElement, ThemeDefinition } from "@/types/presentation";
import { getThemeCardStyle } from "@/lib/themes/builtin-themes";
import { stripNonBreakingSpaces } from "@/lib/layout/typography";
import { cn } from "@/lib/utils";

interface SlideTableProps {
  element: TableElement;
  theme: ThemeDefinition;
  interactive?: boolean;
  isSelected?: boolean;
  onUpdateTable?: (next: TableElement) => void;
}

export function SlideTable({
  element,
  theme,
  interactive = false,
  isSelected = false,
  onUpdateTable,
}: SlideTableProps) {
  const canEdit = interactive && isSelected && Boolean(onUpdateTable);

  const commitHeader = (colIdx: number, raw: string) => {
    if (!onUpdateTable) return;
    const clean = stripNonBreakingSpaces(raw).trim();
    if (clean === element.headers[colIdx]) return;
    const nextHeaders = element.headers.map((h, i) => (i === colIdx ? clean : h));
    onUpdateTable({ ...element, headers: nextHeaders });
  };

  const commitCell = (rowIdx: number, colIdx: number, raw: string) => {
    if (!onUpdateTable) return;
    const clean = stripNonBreakingSpaces(raw).trim();
    if (clean === element.rows[rowIdx]?.[colIdx]) return;
    const nextRows = element.rows.map((row, r) =>
      r === rowIdx ? row.map((cell, c) => (c === colIdx ? clean : cell)) : row
    );
    onUpdateTable({ ...element, rows: nextRows });
  };

  const headerStyleKind = theme.geometry.tableHeaderStyle ?? "accent";
  const headerRowStyle: React.CSSProperties =
    element.headerBgColor
      ? {
          backgroundColor: element.headerBgColor,
          color: element.headerTextColor || theme.palette.accentContrast,
        }
      : headerStyleKind === "subtle"
        ? {
            backgroundColor: theme.palette.background,
            color: theme.palette.textPrimary,
            borderBottom: `2px solid ${theme.palette.accent}`,
          }
        : headerStyleKind === "underline"
          ? {
              backgroundColor: theme.palette.surface,
              color: theme.palette.textPrimary,
              borderBottom: `2px solid ${theme.palette.border}`,
            }
          : {
              backgroundColor: theme.palette.accent,
              color: theme.palette.accentContrast,
            };

  return (
    <div
      className="h-full w-full overflow-hidden"
      style={{
        ...getThemeCardStyle(theme),
        fontFamily: theme.typography.bodyFontVar,
      }}
    >
      <table className="h-full w-full border-collapse text-left text-[17px]">
        <thead>
          <tr style={headerRowStyle}>
            {element.headers.map((h, colIdx) => (
              <th
                key={colIdx}
                className={cn(
                  "px-4 py-3 font-semibold outline-none",
                  headerStyleKind === "underline" &&
                    !element.headerBgColor &&
                    "text-[14px] tracking-wider uppercase",
                  canEdit && "cursor-text focus:ring-2 focus:ring-inset focus:ring-white/60"
                )}
                style={{ fontFamily: theme.typography.displayFontVar }}
                contentEditable={canEdit}
                suppressContentEditableWarning
                onPointerDown={(e) => {
                  if (canEdit) e.stopPropagation();
                }}
                onClick={(e) => {
                  if (canEdit) e.stopPropagation();
                }}
                onBlur={(e) => {
                  if (canEdit) commitHeader(colIdx, e.currentTarget.innerText);
                }}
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
                <td
                  key={cIdx}
                  className={cn(
                    "px-4 py-3 outline-none",
                    canEdit &&
                      "cursor-text focus:bg-[var(--accent-soft)] focus:ring-1 focus:ring-inset focus:ring-[var(--accent-primary)]"
                  )}
                  contentEditable={canEdit}
                  suppressContentEditableWarning
                  onPointerDown={(e) => {
                    if (canEdit) e.stopPropagation();
                  }}
                  onClick={(e) => {
                    if (canEdit) e.stopPropagation();
                  }}
                  onBlur={(e) => {
                    if (canEdit) commitCell(rIdx, cIdx, e.currentTarget.innerText);
                  }}
                >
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
