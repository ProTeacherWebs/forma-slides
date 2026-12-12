"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Copy,
  MagnifyingGlass,
  PencilSimple,
  Trash,
  FolderOpen,
  Check,
  X,
  SortAscending,
} from "@phosphor-icons/react";
import { Presentation, ThemeDefinition } from "@/types/presentation";
import { BUILTIN_THEMES, resolveTheme } from "@/lib/themes/builtin-themes";
import { ScaledSlidePreview } from "@/components/editor/slide-renderer";
import { ProjectSortOption } from "@/lib/storage/ui-prefs";
import { formatRelativeTime } from "@/lib/utils";

interface ProjectGridProps {
  hydrated: boolean;
  presentations: Presentation[];
  customThemes: ThemeDefinition[];
  projectSort: ProjectSortOption;
  onChangeSort: (sort: ProjectSortOption) => void;
  onRename: (id: string, title: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

export function ProjectGrid({
  hydrated,
  presentations,
  customThemes,
  projectSort,
  onChangeSort,
  onRename,
  onDuplicate,
  onDelete,
}: ProjectGridProps) {
  const [query, setQuery] = useState("");
  const [themeFilter, setThemeFilter] = useState<string>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const allThemes = useMemo(
    () => [...customThemes, ...BUILTIN_THEMES],
    [customThemes]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = presentations.filter((p) => {
      const matchesTitle = !q || p.title.toLowerCase().includes(q);
      const matchesTheme = themeFilter === "all" || p.themeId === themeFilter;
      return matchesTitle && matchesTheme;
    });

    return [...list].sort((a, b) => {
      if (projectSort === "createdDesc") return b.createdAt - a.createdAt;
      if (projectSort === "titleAsc") return a.title.localeCompare(b.title, "ru");
      return b.updatedAt - a.updatedAt;
    });
  }, [presentations, query, themeFilter, projectSort]);

  return (
    <section aria-labelledby="projects-heading" className="mt-10">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-baseline gap-2.5">
          <h2 id="projects-heading" className="text-lg font-semibold text-ink">
            Сохранённые презентации
          </h2>
          <span className="font-mono text-xs text-muted">
            {hydrated ? presentations.length : "—"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-64 sm:flex-initial">
            <MagnifyingGlass
              size={15}
              weight="regular"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Найти по названию..."
              className="h-9 w-full rounded-[6px] border border-hairline bg-surface pr-3 pl-9 text-sm text-ink placeholder:text-muted focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <select
            aria-label="Фильтр по стилю"
            value={themeFilter}
            onChange={(e) => setThemeFilter(e.target.value)}
            className="h-9 rounded-[6px] border border-hairline bg-surface px-2.5 text-xs font-medium text-ink focus:border-[var(--accent-primary)] focus:outline-none cursor-pointer"
          >
            <option value="all">Все стили</option>
            {allThemes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <div className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-hairline bg-surface px-2.5">
            <SortAscending size={14} className="shrink-0 text-muted" />
            <select
              aria-label="Сортировка проектов"
              value={projectSort}
              onChange={(e) => onChangeSort(e.target.value as ProjectSortOption)}
              className="bg-transparent text-xs font-medium text-ink focus:outline-none cursor-pointer"
            >
              <option value="updatedDesc">Сначала недавние</option>
              <option value="createdDesc">По дате создания</option>
              <option value="titleAsc">По алфавиту</option>
            </select>
          </div>
        </div>
      </div>

      {!hydrated ? (
        <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-2.5">
              <div className="aspect-video w-full animate-pulse rounded-[8px] border border-hairline bg-surface" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-recess" />
              <div className="h-3 w-1/3 animate-pulse rounded bg-recess" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-[10px] border border-dashed border-hairline bg-surface px-6 py-14 text-center">
          <FolderOpen size={32} weight="duotone" className="text-muted" />
          <p className="mt-3 text-sm font-medium text-ink">
            {query.trim() || themeFilter !== "all"
              ? "По заданным условиям презентации не найдены"
              : "У вас пока нет презентаций"}
          </p>
          <p className="mt-1 text-xs text-muted">
            {query.trim() || themeFilter !== "all"
              ? "Очистите поиск или выберите другой стиль оформления."
              : "Опишите тему выше или нажмите «Чистый слайд» в верхнем меню."}
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((deck) => {
            const theme = resolveTheme(deck.themeId, customThemes);
            const firstSlide = deck.slides[0];
            const isRenaming = editingId === deck.id;
            const isDeleting = confirmDeleteId === deck.id;

            return (
              <article key={deck.id} className="group flex flex-col">
                <Link
                  href={`/editor/${deck.id}`}
                  className="relative block overflow-hidden rounded-[8px] border border-hairline bg-surface transition-colors group-hover:border-[var(--accent-primary)]/60"
                >
                  {firstSlide && <ScaledSlidePreview slide={firstSlide} theme={theme} />}
                </Link>

                <div className="mt-2.5 flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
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
                          className="h-8 flex-1 rounded-[4px] border border-[var(--accent-primary)] bg-surface px-2 text-sm font-medium text-ink focus:outline-none"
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
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-hairline bg-surface text-muted cursor-pointer"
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

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
                      <span>{theme.name}</span>
                      <span>
                        <span className="font-mono">{deck.slides.length}</span> сл.
                      </span>
                      <span>{formatRelativeTime(deck.updatedAt)}</span>
                    </div>
                  </div>

                  {isDeleting ? (
                    <div className="flex shrink-0 items-center gap-1 rounded-[6px] border border-hairline bg-surface px-2 py-1">
                      <span className="text-[11px] font-medium text-[var(--status-danger)]">
                        Удалить?
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onDelete(deck.id);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded-[4px] bg-[var(--status-danger)] px-2 py-0.5 text-[11px] font-medium text-white cursor-pointer"
                      >
                        Да
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-[4px] border border-hairline bg-recess px-2 py-0.5 text-[11px] font-medium text-ink cursor-pointer"
                      >
                        Нет
                      </button>
                    </div>
                  ) : (
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        title="Переименовать"
                        aria-label="Переименовать"
                        onClick={() => {
                          setEditingId(deck.id);
                          setDraftTitle(deck.title);
                        }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-muted transition-colors hover:bg-surface hover:text-ink cursor-pointer"
                      >
                        <PencilSimple size={15} weight="regular" />
                      </button>
                      <button
                        type="button"
                        title="Дублировать"
                        aria-label="Дублировать"
                        onClick={() => onDuplicate(deck.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-muted transition-colors hover:bg-surface hover:text-ink cursor-pointer"
                      >
                        <Copy size={15} weight="regular" />
                      </button>
                      <button
                        type="button"
                        title="Удалить"
                        aria-label="Удалить"
                        onClick={() => setConfirmDeleteId(deck.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-muted transition-colors hover:bg-surface hover:text-[var(--status-danger)] cursor-pointer"
                      >
                        <Trash size={15} weight="regular" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
