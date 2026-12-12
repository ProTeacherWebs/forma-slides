"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Cpu } from "@phosphor-icons/react";
import { ModelPreference } from "@/types/presentation";
import { cn } from "@/lib/utils";

interface AiStatusSnapshot {
  gemini: { configured: boolean; model: string };
  groq: { configured: boolean; model: string };
  ready: boolean;
}

let cachedAiStatus: AiStatusSnapshot | null = null;
let inFlightAiStatus: Promise<AiStatusSnapshot | null> | null = null;

async function fetchAiStatusOnce(): Promise<AiStatusSnapshot | null> {
  if (cachedAiStatus) return cachedAiStatus;
  if (!inFlightAiStatus) {
    inFlightAiStatus = fetch("/api/ai/status")
      .then((res) => (res.ok ? (res.json() as Promise<AiStatusSnapshot>) : null))
      .then((data) => {
        if (data) cachedAiStatus = data;
        return data;
      })
      .catch(() => null)
      .finally(() => {
        inFlightAiStatus = null;
      });
  }
  return inFlightAiStatus;
}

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
  const [status, setStatus] = useState<AiStatusSnapshot | null>(cachedAiStatus);

  useEffect(() => {
    let active = true;
    fetchAiStatusOnce().then((res) => {
      if (active && res) setStatus(res);
    });
    return () => {
      active = false;
    };
  }, []);

  const getOptionTitle = (opt: (typeof OPTIONS)[number]): string => {
    if (!status) return opt.hint;
    if (opt.value === "gemini") {
      return `${opt.hint} (${status.gemini.model} · ${
        status.gemini.configured ? "ключ задан" : "ключ не задан в .env.local"
      })`;
    }
    if (opt.value === "groq") {
      return `${opt.hint} (${status.groq.model} · ${
        status.groq.configured ? "ключ задан" : "ключ не задан в .env.local"
      })`;
    }
    return `${opt.hint} · Gemini: ${
      status.gemini.configured ? "OK" : "—"
    }, Groq: ${status.groq.configured ? "OK" : "—"}`;
  };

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
        const indicatorConfigured =
          opt.value === "gemini"
            ? status?.gemini.configured
            : opt.value === "groq"
              ? status?.groq.configured
              : status?.ready;

        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            title={getOptionTitle(opt)}
            onClick={() => onChange(opt.value)}
            className={cn(
              "relative inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer",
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
            {status && opt.value !== "auto" && (
              <span
                className={cn(
                  "relative z-10 h-1.5 w-1.5 rounded-full shrink-0",
                  indicatorConfigured
                    ? "bg-[var(--status-success)]"
                    : "bg-muted/40"
                )}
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
