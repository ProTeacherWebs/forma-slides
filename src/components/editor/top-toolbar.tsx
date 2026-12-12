"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowCounterClockwise,
  ArrowClockwise,
  ArrowLeft,
  ChartBar,
  Export,
  Image as ImageIcon,
  Moon,
  Play,
  Plus,
  SidebarSimple,
  Square,
  Sun,
  Table,
  TextT,
  FlowArrow,
} from "@phosphor-icons/react";
import { ElementType, ModelPreference } from "@/types/presentation";
import { ModelSwitcher } from "@/components/ui/model-switcher";
import { useUiTheme } from "@/components/providers/theme-provider";
import { cn } from "@/lib/utils";

interface TopToolbarProps {
  title: string;
  onRename: (nextTitle: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  undoLabel?: string;
  redoLabel?: string;
  onUndo: () => void;
  onRedo: () => void;
  modelPreference: ModelPreference;
  onChangeModel: (pref: ModelPreference) => void;
  onAddElement: (type: ElementType) => void;
  onPresent: () => void;
  onToggleInspector: () => void;
  onNotifyExportNotice: (format: "PDF" | "PPTX") => void;
}

export function TopToolbar({
  title,
  onRename,
  canUndo,
  canRedo,
  undoLabel,
  redoLabel,
  onUndo,
  onRedo,
  modelPreference,
  onChangeModel,
  onAddElement,
  onPresent,
  onToggleInspector,
  onNotifyExportNotice,
}: TopToolbarProps) {
  const { theme, toggleTheme } = useUiTheme();
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(title);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);

  const commitTitle = () => {
    if (draftTitle.trim()) {
      onRename(draftTitle.trim());
    } else {
      setDraftTitle(title);
    }
    setEditingTitle(false);
  };

  return (
    <header className="relative z-30 flex h-[52px] shrink-0 items-center justify-between gap-2 border-b border-hairline bg-surface px-3 sm:px-4">
      {/* Left: Back + Title */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <Link
          href="/"
          aria-label="Вернуться к проектам"
          title="К списку проектов"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-hairline bg-chrome text-ink transition-colors hover:bg-recess"
        >
          <ArrowLeft size={16} weight="regular" />
        </Link>

        {editingTitle ? (
          <input
            type="text"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitTitle();
              if (e.key === "Escape") {
                setDraftTitle(title);
                setEditingTitle(false);
              }
            }}
            autoFocus
            className="h-8 w-48 rounded-[4px] border border-[var(--accent-primary)] bg-recess px-2 text-sm font-semibold text-ink focus:outline-none sm:w-64"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraftTitle(title);
              setEditingTitle(true);
            }}
            title="Нажмите, чтобы переименовать"
            className="max-w-[160px] truncate rounded-[4px] px-1.5 py-1 text-left text-sm font-semibold text-ink transition-colors hover:bg-recess sm:max-w-[260px] cursor-pointer"
          >
            {title}
          </button>
        )}

        {/* Undo / Redo */}
        <div className="hidden items-center gap-0.5 pl-2 border-l border-hairline sm:flex">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            title={canUndo ? `Отменить: ${undoLabel || "действие"} (Ctrl+Z)` : "Нечего отменять"}
            aria-label="Отменить"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-ink transition-colors hover:bg-recess disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <ArrowCounterClockwise size={15} weight="regular" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            title={canRedo ? `Повторить: ${redoLabel || "действие"} (Ctrl+Y)` : "Нечего повторять"}
            aria-label="Повторить"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-ink transition-colors hover:bg-recess disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <ArrowClockwise size={15} weight="regular" />
          </button>
        </div>
      </div>

      {/* Center: Add element + Model switcher */}
      <div className="flex items-center gap-2">
        <div className="relative">
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              setShowAddMenu((v) => !v);
              setShowExportMenu(false);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-hairline bg-chrome px-2.5 text-xs font-medium text-ink transition-colors hover:bg-recess whitespace-nowrap cursor-pointer"
          >
            <Plus size={14} weight="bold" />
            <span className="hidden sm:inline">Добавить блок</span>
          </motion.button>

          {showAddMenu && (
            <div
              className="absolute top-11 left-0 z-40 w-48 rounded-[8px] border border-hairline bg-surface p-1.5"
              style={{ boxShadow: "var(--shadow-popover)" }}
            >
              {[
                { type: "text" as const, label: "Текстовый блок", icon: TextT },
                { type: "chart" as const, label: "Диаграмма / график", icon: ChartBar },
                { type: "table" as const, label: "Таблица", icon: Table },
                { type: "diagram" as const, label: "Блок-схема", icon: FlowArrow },
                { type: "image" as const, label: "Изображение", icon: ImageIcon },
                { type: "shape" as const, label: "Фигура / плашка", icon: Square },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => {
                      onAddElement(item.type);
                      setShowAddMenu(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-recess cursor-pointer"
                  >
                    <Icon size={15} weight="regular" className="text-muted" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="hidden lg:block">
          <ModelSwitcher
            value={modelPreference}
            onChange={onChangeModel}
            compact
            layoutPrefix="editor-model"
          />
        </div>
      </div>

      {/* Right: Theme, Present, Export, Mobile Inspector */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Переключить тему интерфейса"
          className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-hairline bg-chrome text-ink transition-colors hover:bg-recess cursor-pointer"
        >
          {theme === "light" ? <Moon size={15} /> : <Sun size={15} />}
        </button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={onPresent}
          className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-hairline bg-chrome px-2.5 text-xs font-medium text-ink transition-colors hover:bg-recess whitespace-nowrap cursor-pointer"
        >
          <Play size={14} weight="fill" />
          <span className="hidden md:inline">Показать</span>
        </motion.button>

        <div className="relative">
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              setShowExportMenu((v) => !v);
              setShowAddMenu(false);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--accent-primary)] px-3 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap cursor-pointer"
          >
            <Export size={14} weight="bold" />
            <span>Экспорт</span>
          </motion.button>

          {showExportMenu && (
            <div
              className="absolute top-11 right-0 z-40 w-56 rounded-[8px] border border-hairline bg-surface p-1.5"
              style={{ boxShadow: "var(--shadow-popover)" }}
            >
              <button
                type="button"
                onClick={() => {
                  setShowExportMenu(false);
                  onNotifyExportNotice("PDF");
                }}
                className="flex w-full flex-col rounded-[4px] px-2.5 py-2 text-left transition-colors hover:bg-recess cursor-pointer"
              >
                <span className="text-xs font-semibold text-ink">Векторный PDF</span>
                <span className="text-[11px] text-muted">Выделяемый текст и графики</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowExportMenu(false);
                  onNotifyExportNotice("PPTX");
                }}
                className="flex w-full flex-col rounded-[4px] px-2.5 py-2 text-left transition-colors hover:bg-recess cursor-pointer"
              >
                <span className="text-xs font-semibold text-ink">Редактируемый PPTX</span>
                <span className="text-[11px] text-muted">Нативные диаграммы и шрифты</span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleInspector}
          aria-label="Открыть панель инспектора"
          className={cn(
            "inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-hairline bg-chrome text-ink transition-colors hover:bg-recess xl:hidden cursor-pointer"
          )}
        >
          <SidebarSimple size={16} weight="regular" />
        </button>
      </div>
    </header>
  );
}
