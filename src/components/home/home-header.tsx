"use client";

import { Moon, Plus, Sun, ClockCounterClockwise, FolderSimple } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { BrandMark } from "@/components/ui/brand-mark";
import { ModelSwitcher } from "@/components/ui/model-switcher";
import { useUiTheme } from "@/components/providers/theme-provider";
import { ModelPreference } from "@/types/presentation";
import { cn } from "@/lib/utils";

interface HomeHeaderProps {
  activeSection: "projects" | "history";
  onChangeSection: (section: "projects" | "history") => void;
  modelPreference: ModelPreference;
  onChangeModel: (pref: ModelPreference) => void;
  onCreateBlank: () => void;
}

export function HomeHeader({
  activeSection,
  onChangeSection,
  modelPreference,
  onChangeModel,
  onCreateBlank,
}: HomeHeaderProps) {
  const { theme, toggleTheme } = useUiTheme();

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-hairline bg-chrome/95 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <BrandMark />

          <nav aria-label="Разделы" className="hidden items-center gap-1 sm:flex">
            {[
              { id: "projects" as const, label: "Проекты", icon: FolderSimple },
              { id: "history" as const, label: "История", icon: ClockCounterClockwise },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeSection(item.id)}
                  className={cn(
                    "relative inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer",
                    active ? "text-ink" : "text-muted hover:text-ink"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="home-nav-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-[6px] bg-surface border border-hairline"
                    />
                  )}
                  <Icon size={16} weight="regular" className="relative z-10" />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden md:block">
            <ModelSwitcher
              value={modelPreference}
              onChange={onChangeModel}
              layoutPrefix="home-model"
            />
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "light" ? "Включить тёмную тему" : "Включить светлую тему"}
            title={theme === "light" ? "Тёмная тема" : "Светлая тема"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-hairline bg-surface text-ink transition-colors hover:bg-recess cursor-pointer"
          >
            {theme === "light" ? <Moon size={18} weight="regular" /> : <Sun size={18} weight="regular" />}
          </button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={onCreateBlank}
            className="inline-flex h-10 items-center gap-2 rounded-[6px] border border-hairline bg-surface px-3.5 text-sm font-medium text-ink transition-colors hover:bg-recess whitespace-nowrap cursor-pointer"
          >
            <Plus size={16} weight="bold" />
            <span className="hidden sm:inline">Пустой проект</span>
            <span className="sm:hidden">Новый</span>
          </motion.button>
        </div>
      </div>
    </header>
  );
}
