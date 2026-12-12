"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Copy,
  MagnifyingGlass,
  PencilSimple,
  Trash,
  FolderOpen,
  Check,
  X,
} from "@phosphor-icons/react";
import { Presentation, ThemeDefinition } from "@/types/presentation";
import { resolveTheme } from "@/lib/themes/builtin-themes";
import { ScaledSlidePreview } from "@/components/editor/slide-renderer";
import { formatRelativeTime } from "@/lib/utils";

interface ProjectGridProps {
  presentations: Presentation[];
  customThemes: ThemeDefinition[];
  onRename: (id: string, title: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

export function ProjectGrid({
  presentations,
  customThemes,
  onRename,
  onDuplicate,
  onDelete,
}: ProjectGridProps) {
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = presentations.filter((p) =>
    p.title.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <section aria-labelledby="projects-heading" className="mt-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-baseline gap-3">
          <h2 id="projects-heading" className="text-lg font-semibold text-ink">
            Ваши презентации
          </h2>
          <span className="font-mono text-xs text-muted">{presentations.length}</span>
        </div>

        <div className="relative w-full sm:w-72">
          <MagnifyingGlass
            size={15}
            weight="regular"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по названию..."
            className="h-9 w-full rounded-[6px] border border-hairline bg-surface pr-3 pl-9 text-sm text-ink placeholder:text-muted focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-[10px] border border-dashed border-hairline bg-surface px-6 py-14 text-center">
          <FolderOpen size={32} weight="duotone" className="text-muted" />
          <p className="mt-3 text-sm font-medium text-ink">
            {query.trim()
              ? "По вашему запросу ничего не найдено"
              : "У вас пока нет сохранённых презентаций"}
          </p>
          <p className="mt-1 text-xs text-muted">
            {query.trim()
              ? "Попробуйте изменить ключевое слово поиска."
              : "Введите тему в форме выше или создайте пустой проект."}
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((deck) => {
            const theme = resolveTheme(deck.themeId, customThemes);
            const firstSlide = deck.slides[0];
            const isRenaming = editingId === deck.id;
            const isDeleting = confirmDeleteId === deck.id;

            return (
              <motion.article
                key={deck.id}
                layout
                className="group flex flex-col overflow-hidden rounded-[10px] border border-hairline bg-surface transition-colors hover:border-[var(--accent-primary)]/50"
              >
                <Link
                  href={`/editor/${deck.id}`}
                  className="relative block border-b border-hairline bg-recess focus:outline-none"
                >
                  {firstSlide && <ScaledSlidePreview slide={firstSlide} theme={theme} />}
                  <span className="absolute right-2.5 bottom-2.5 rounded-[4px] border border-hairline bg-surface/95 px-2 py-0.5 font-mono text-[11px] font-medium text-ink">
                    {deck.slides.length} сл.
                  </span>
                </Link>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    {isRenaming ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              onRename(deck.id, draftTitle);
                              setEditingId(null);
                            } else if (e.key === "Escape") {
                              setEditingId(null);
                            }
                          }}
                          autoFocus
                          className="h-8 flex-1 rounded-[4px] border border-[var(--accent-primary)] bg-recess px-2 text-sm font-medium text-ink focus:outline-none"
                        />
                        <button
                          type="button"
                          aria-label="Сохранить название"
                          onClick={() => {
                            onRename(deck.id, draftTitle);
                            setEditingId(null);
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] bg-[var(--accent-primary)] text-white cursor-pointer"
                        >
                          <Check size={14} weight="bold" />
                        </button>
                        <button
                          type="button"
                          aria-label="Отменить переименование"
                          onClick={() => setEditingId(null)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-hairline bg-recess text-muted cursor-pointer"
                        >
                          <X size={14} weight="bold" />
                        </button>
                      </div>
                    ) : (
                      <Link
                        href={`/editor/${deck.id}`}
                        className="line-clamp-1 text-sm font-semibold text-ink hover:text-[var(--accent-primary)]"
                      >
                        {deck.title}
                      </Link>
                    )}

                    <div className="mt-1.5 flex items-center gap-2 text-xs text-muted">
                      <span>{theme.name}</span>
                      <span>·</span>
                      <span>{formatRelativeTime(deck.updatedAt)}</span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-hairline pt-3">
                    {isDeleting ? (
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[var(--status-danger)]">
                          Удалить проект?
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(deck.id);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded-[4px] bg-[var(--status-danger)] px-2.5 py-1 text-xs font-medium text-white cursor-pointer"
                          >
                            Да
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-[4px] border border-hairline bg-recess px-2.5 py-1 text-xs font-medium text-ink cursor-pointer"
                          >
                            Нет
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <Link
                          href={`/editor/${deck.id}`}
                          className="text-xs font-medium text-[var(--accent-primary)] hover:underline whitespace-nowrap"
                        >
                          Открыть в редакторе
                        </Link>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            title="Переименовать"
                            aria-label="Переименовать"
                            onClick={() => {
                              setEditingId(deck.id);
                              setDraftTitle(deck.title);
                            }}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-muted transition-colors hover:bg-recess hover:text-ink cursor-pointer"
                          >
                            <PencilSimple size={15} weight="regular" />
                          </button>
                          <button
                            type="button"
                            title="Дублировать"
                            aria-label="Дублировать"
                            onClick={() => onDuplicate(deck.id)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-muted transition-colors hover:bg-recess hover:text-ink cursor-pointer"
                          >
                            <Copy size={15} weight="regular" />
                          </button>
                          <button
                            type="button"
                            title="Удалить"
                            aria-label="Удалить"
                            onClick={() => setConfirmDeleteId(deck.id)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-muted transition-colors hover:bg-recess hover:text-[var(--status-danger)] cursor-pointer"
                          >
                            <Trash size={15} weight="regular" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </section>
  );
}
