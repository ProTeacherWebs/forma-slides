"use client";

import { motion } from "motion/react";
import { Cpu } from "@phosphor-icons/react";
import { ModelPreference } from "@/types/presentation";
import { cn } from "@/lib/utils";

const OPTIONS: Array<{ value: ModelPreference; label: string; hint: string }> = [
  {
    value: "auto",
    label: "Авто",
    hint: "Gemini Hydrogen для структуры, Groq GPT для быстрых правок и резерва",
  },
  {
    value: "gemini",
    label: "Gemini Hydrogen",
    hint: "Основная модель Google Gemini семейства Hydrogen",
  },
  {
    value: "groq",
    label: "Groq GPT",
    hint: "Быстрая модель OpenAI/GPT на инфраструктуре Groq",
  },
];

export function ModelSwitcher({
  value,
  onChange,
  compact = false,
  layoutPrefix = "model",
}: {
  value: ModelPreference;
  onChange: (value: ModelPreference) => void;
  compact?: boolean;
  layoutPrefix?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Выбор активной AI-модели"
      className="inline-flex items-center rounded-[6px] border border-hairline bg-recess p-0.5"
    >
      {!compact && (
        <span className="hidden items-center gap-1.5 px-2 text-xs text-muted xl:inline-flex">
          <Cpu size={14} weight="regular" />
          <span>Модель:</span>
        </span>
      )}
      {OPTIONS.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            title={opt.hint}
            onClick={() => onChange(opt.value)}
            className={cn(
              "relative rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer",
              active ? "text-ink" : "text-muted hover:text-ink"
            )}
          >
            {active && (
              <motion.span
                layoutId={`${layoutPrefix}-pill`}
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                className="absolute inset-0 rounded-[4px] bg-surface border border-hairline shadow-xs"
              />
            )}
            <span className="relative z-10">
              {compact && opt.value === "gemini"
                ? "Gemini"
                : compact && opt.value === "groq"
                  ? "Groq"
                  : opt.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
