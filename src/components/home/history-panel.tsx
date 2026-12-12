"use client";

import Link from "next/link";
import { ClockCounterClockwise, ArrowUpRight } from "@phosphor-icons/react";
import { ActivityAction, ActivityLogItem } from "@/types/presentation";
import { formatRelativeTime } from "@/lib/utils";

const ACTION_LABELS: Record<ActivityAction, string> = {
  created: "Создание",
  imported: "Импорт",
  ai_edit: "AI-правка",
  exported_pdf: "Экспорт PDF",
  exported_pptx: "Экспорт PPTX",
  renamed: "Переименование",
  restored_version: "Откат версии",
};

export function HistoryPanel({ items }: { items: ActivityLogItem[] }) {
  return (
    <section aria-labelledby="history-heading" className="mt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 id="history-heading" className="text-lg font-semibold text-ink">
            История проектов
          </h2>
          <p className="mt-1 text-xs text-muted">
            Журнал создания, импорта, массовых AI-правок и экспорта презентаций.
          </p>
        </div>
        <span className="font-mono text-xs text-muted">{items.length} записей</span>
      </div>

      {items.length === 0 ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-[10px] border border-dashed border-hairline bg-surface px-6 py-12 text-center">
          <ClockCounterClockwise size={28} weight="duotone" className="text-muted" />
          <p className="mt-3 text-sm font-medium text-ink">История действий пока пуста</p>
          <p className="mt-1 text-xs text-muted">
            После создания или редактирования презентации здесь появятся записи событий.
          </p>
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-[10px] border border-hairline bg-surface divide-y divide-hairline">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-[4px] border border-hairline bg-recess px-2 py-0.5 font-mono text-[11px] font-medium text-ink">
                    {ACTION_LABELS[item.action]}
                  </span>
                  <Link
                    href={`/editor/${item.presentationId}`}
                    className="truncate text-sm font-medium text-ink hover:text-[var(--accent-primary)]"
                  >
                    {item.presentationTitle}
                  </Link>
                </div>
                <p className="mt-1 text-xs text-muted">{item.summary}</p>
              </div>

              <div className="flex shrink-0 items-center gap-3">
                <span className="font-mono text-xs text-muted">
                  {formatRelativeTime(item.createdAt)}
                </span>
                <Link
                  href={`/editor/${item.presentationId}`}
                  className="inline-flex items-center gap-1 rounded-[4px] border border-hairline bg-recess px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:bg-surface whitespace-nowrap"
                >
                  <span>Открыть</span>
                  <ArrowUpRight size={13} weight="bold" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
