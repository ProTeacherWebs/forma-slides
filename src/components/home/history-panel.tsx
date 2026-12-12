"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ClockCounterClockwise,
  ArrowUpRight,
  MagnifyingGlass,
  Trash,
} from "@phosphor-icons/react";
import { ActivityAction, ActivityLogItem } from "@/types/presentation";
import { cn, formatRelativeTime } from "@/lib/utils";

const ACTION_LABELS: Record<ActivityAction, string> = {
  created: "Создание",
  imported: "Импорт",
  ai_edit: "AI-правка",
  exported_pdf: "Экспорт PDF",
  exported_pptx: "Экспорт PPTX",
  renamed: "Переименование",
  restored_version: "Откат версии",
};

interface HistoryPanelProps {
  items: ActivityLogItem[];
  existingProjectIds: Set<string>;
  onClearHistory: () => void;
}

export function HistoryPanel({
  items,
  existingProjectIds,
  onClearHistory,
}: HistoryPanelProps) {
  const [filterAction, setFilterAction] = useState<ActivityAction | "all">("all");
  const [query, setQuery] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchesAction = filterAction === "all" || item.action === filterAction;
      const matchesQuery =
        !q ||
        item.presentationTitle.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q);
      return matchesAction && matchesQuery;
    });
  }, [items, filterAction, query]);

  return (
    <section aria-labelledby="history-heading" className="mt-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="history-heading" className="text-lg font-semibold text-ink">
            История проектов
          </h2>
          <p className="mt-1 text-xs text-muted">
            Журнал создания, импорта, массовых AI-правок и экспорта презентаций.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-muted">{filtered.length} записей</span>
          {items.length > 0 &&
            (confirmClear ? (
              <div className="flex items-center gap-1.5 rounded-[6px] border border-hairline bg-surface px-2.5 py-1">
                <span className="text-xs text-[var(--status-danger)]">Очистить журнал?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                  }}
                  className="rounded-[4px] bg-[var(--status-danger)] px-2 py-0.5 text-[11px] font-medium text-white cursor-pointer"
                >
                  Да
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-[4px] border border-hairline bg-recess px-2 py-0.5 text-[11px] font-medium text-ink cursor-pointer"
                >
                  Нет
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-hairline bg-surface px-2.5 text-xs font-medium text-muted hover:text-[var(--status-danger)] cursor-pointer"
              >
                <Trash size={14} />
                <span>Очистить</span>
              </button>
            ))}
        </div>
      </div>

      {/* Filters */}
      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setFilterAction("all")}
            className={cn(
              "rounded-[6px] border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
              filterAction === "all"
                ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                : "border-hairline bg-surface text-muted hover:text-ink"
            )}
          >
            Все
          </button>
          {(Object.keys(ACTION_LABELS) as ActivityAction[]).map((action) => (
            <button
              key={action}
              type="button"
              onClick={() => setFilterAction(action)}
              className={cn(
                "rounded-[6px] border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                filterAction === action
                  ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                  : "border-hairline bg-surface text-muted hover:text-ink"
              )}
            >
              {ACTION_LABELS[action]}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <MagnifyingGlass
            size={14}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Фильтр по проекту или событию..."
            className="h-8 w-full rounded-[6px] border border-hairline bg-surface pr-3 pl-8 text-xs text-ink placeholder:text-muted focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-[10px] border border-dashed border-hairline bg-surface px-6 py-12 text-center">
          <ClockCounterClockwise size={28} weight="duotone" className="text-muted" />
          <p className="mt-3 text-sm font-medium text-ink">
            {items.length === 0
              ? "История действий пока пуста"
              : "Подходящих записей не найдено"}
          </p>
          <p className="mt-1 text-xs text-muted">
            {items.length === 0
              ? "После создания или редактирования презентации здесь появятся записи событий."
              : "Измените фильтр типа события или поисковый запрос."}
          </p>
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-[10px] border border-hairline bg-surface divide-y divide-hairline">
          {filtered.map((item) => {
            const exists = existingProjectIds.has(item.presentationId);
            return (
              <div
                key={item.id}
                className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-[4px] border border-hairline bg-recess px-2 py-0.5 font-mono text-[11px] font-medium text-ink">
                      {ACTION_LABELS[item.action]}
                    </span>
                    {exists ? (
                      <Link
                        href={`/editor/${item.presentationId}`}
                        className="truncate text-sm font-medium text-ink hover:text-[var(--accent-primary)]"
                      >
                        {item.presentationTitle}
                      </Link>
                    ) : (
                      <span className="truncate text-sm font-medium text-muted">
                        {item.presentationTitle}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-muted">{item.summary}</p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span className="font-mono text-xs text-muted">
                    {formatRelativeTime(item.createdAt)}
                  </span>
                  {exists ? (
                    <Link
                      href={`/editor/${item.presentationId}`}
                      className="inline-flex items-center gap-1 rounded-[4px] border border-hairline bg-recess px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:bg-surface whitespace-nowrap"
                    >
                      <span>Открыть</span>
                      <ArrowUpRight size={13} weight="bold" />
                    </Link>
                  ) : (
                    <span className="rounded-[4px] border border-hairline bg-chrome px-2 py-1 text-[11px] text-muted whitespace-nowrap">
                      Проект удалён
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
