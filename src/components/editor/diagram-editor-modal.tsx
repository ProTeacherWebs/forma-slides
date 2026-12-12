"use client";

import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Check, Plus, Trash, X } from "@phosphor-icons/react";
import { DiagramElement, ThemeDefinition } from "@/types/presentation";
import { SlideDiagram } from "@/components/editor/slide-diagram";
import { cn, generateId } from "@/lib/utils";

const VARIANTS: Array<{ id: DiagramElement["variant"]; label: string }> = [
  { id: "process_steps", label: "Этапы процесса" },
  { id: "hierarchy", label: "Иерархия" },
  { id: "cycle", label: "Цикл" },
];

interface DiagramEditorModalProps {
  element: DiagramElement | null;
  theme: ThemeDefinition;
  onSave: (next: DiagramElement) => void;
  onClose: () => void;
}

export function DiagramEditorModal({
  element,
  theme,
  onSave,
  onClose,
}: DiagramEditorModalProps) {
  const [draft, setDraft] = useState<DiagramElement | null>(() =>
    element ? structuredClone(element) : null
  );

  useEffect(() => {
    setDraft(element ? structuredClone(element) : null);
  }, [element]);

  if (!element || !draft) return null;

  const addNode = () => {
    if (draft.nodes.length >= 6) return;
    setDraft({
      ...draft,
      nodes: [
        ...draft.nodes,
        {
          id: generateId("n"),
          title: `Этап ${draft.nodes.length + 1}`,
          subtitle: "Описание шага или блока",
        },
      ],
    });
  };

  const removeNode = (id: string) => {
    if (draft.nodes.length <= 2) return;
    setDraft({
      ...draft,
      nodes: draft.nodes.filter((n) => n.id !== id),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="diagram-editor-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.16 }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-[10px] border border-hairline bg-surface"
        style={{ boxShadow: "var(--shadow-modal)" }}
      >
        <div className="flex items-center justify-between border-b border-hairline px-5 py-3.5">
          <div>
            <h2 id="diagram-editor-title" className="text-base font-semibold text-ink">
              Редактор блок-схемы
            </h2>
            <p className="text-xs text-muted">
              Выберите тип схемы и отредактируйте узлы (от 2 до 6).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть редактор схемы"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-muted hover:bg-recess hover:text-ink cursor-pointer"
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-4">
            <div>
              <span className="block text-xs font-medium text-muted">Тип композиции</span>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {VARIANTS.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, variant: v.id })}
                    className={cn(
                      "rounded-[6px] border px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer",
                      draft.variant === v.id
                        ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                        : "border-hairline bg-chrome text-ink hover:bg-recess"
                    )}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">
                Узлы схемы ({draft.nodes.length}/6)
              </span>
              <button
                type="button"
                disabled={draft.nodes.length >= 6}
                onClick={addNode}
                className="inline-flex h-7 items-center gap-1 rounded-[4px] border border-hairline bg-chrome px-2.5 text-[11px] font-medium text-ink hover:bg-recess disabled:opacity-40 cursor-pointer"
              >
                <Plus size={12} weight="bold" />
                <span>Добавить узел</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {draft.nodes.map((node, idx) => (
                <div
                  key={node.id}
                  className="rounded-[6px] border border-hairline bg-chrome p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-[var(--accent-primary)]">
                      Узел {String(idx + 1).padStart(2, "0")}
                    </span>
                    {draft.nodes.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeNode(node.id)}
                        aria-label="Удалить узел"
                        className="text-muted hover:text-[var(--status-danger)] cursor-pointer"
                      >
                        <Trash size={13} />
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={node.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraft({
                        ...draft,
                        nodes: draft.nodes.map((n) =>
                          n.id === node.id ? { ...n, title: val } : n
                        ),
                      });
                    }}
                    placeholder="Заголовок узла"
                    className="h-8 w-full rounded-[4px] border border-hairline bg-surface px-2.5 text-xs font-medium text-ink focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={node.subtitle || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraft({
                        ...draft,
                        nodes: draft.nodes.map((n) =>
                          n.id === node.id ? { ...n, subtitle: val } : n
                        ),
                      });
                    }}
                    placeholder="Пояснение (необязательно)"
                    className="h-8 w-full rounded-[4px] border border-hairline bg-surface px-2.5 text-xs text-muted focus:border-[var(--accent-primary)] focus:text-ink focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-between rounded-[8px] border border-hairline bg-recess p-4">
            <span className="mb-2 text-xs font-medium text-muted">Предпросмотр</span>
            <div
              className="h-[320px] w-full overflow-hidden rounded-[6px] p-3"
              style={{ backgroundColor: theme.palette.background }}
            >
              <SlideDiagram element={draft} theme={theme} />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-hairline bg-chrome px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-[6px] border border-hairline bg-surface px-4 text-xs font-medium text-ink hover:bg-recess cursor-pointer"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--accent-primary)] px-4 text-xs font-medium text-white hover:bg-[var(--accent-hover)] cursor-pointer"
          >
            <Check size={14} weight="bold" />
            <span>Применить схему</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
