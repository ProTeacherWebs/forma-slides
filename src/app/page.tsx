"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ClockCounterClockwise, FolderSimple } from "@phosphor-icons/react";
import { useWorkspaceStore } from "@/store/workspace-store";
import { BUILTIN_THEMES } from "@/lib/themes/builtin-themes";
import { HomeHeader } from "@/components/home/home-header";
import { CreatorPanel } from "@/components/home/creator-panel";
import { ProjectGrid } from "@/components/home/project-grid";
import { HistoryPanel } from "@/components/home/history-panel";
import { ModelSwitcher } from "@/components/ui/model-switcher";
import { cn } from "@/lib/utils";

export default function HomePage() {
  const router = useRouter();
  const [section, setSection] = useState<"projects" | "history">("projects");

  const hydrated = useWorkspaceStore((s) => s.hydrated);
  const presentations = useWorkspaceStore((s) => s.presentations);
  const customThemes = useWorkspaceStore((s) => s.customThemes);
  const activity = useWorkspaceStore((s) => s.activity);
  const modelPreference = useWorkspaceStore((s) => s.modelPreference);
  const projectSort = useWorkspaceStore((s) => s.projectSort);
  const setModelPreference = useWorkspaceStore((s) => s.setModelPreference);
  const setProjectSort = useWorkspaceStore((s) => s.setProjectSort);
  const createBlankPresentation = useWorkspaceStore((s) => s.createBlankPresentation);
  const createMockPresentation = useWorkspaceStore((s) => s.createMockPresentation);
  const startStreamingPresentation = useWorkspaceStore(
    (s) => s.startStreamingPresentation
  );
  const renamePresentation = useWorkspaceStore((s) => s.renamePresentation);
  const duplicatePresentation = useWorkspaceStore((s) => s.duplicatePresentation);
  const deletePresentation = useWorkspaceStore((s) => s.deletePresentation);
  const clearActivity = useWorkspaceStore((s) => s.clearActivity);

  const allThemes = [...customThemes, ...BUILTIN_THEMES];
  const existingProjectIds = useMemo(
    () => new Set(presentations.map((p) => p.id)),
    [presentations]
  );

  const handleBlank = () => {
    const deck = createBlankPresentation();
    router.push(`/editor/${deck.id}`);
  };

  const handleGenerate = (params: {
    mode: "topic" | "text" | "file";
    title: string;
    topic: string;
    slideCount: number;
    themeId: string;
    sourceText?: string;
    materialMode?: "rework" | "preserve";
    sourceLabel?: string;
  }) => {
    if (params.mode === "file") {
      const deck = createMockPresentation({
        title: params.title,
        slideCount: params.slideCount,
        themeId: params.themeId,
        sourceLabel: params.sourceLabel,
      });
      router.push(`/editor/${deck.id}`);
      return;
    }

    const deck = startStreamingPresentation({
      topic: params.topic,
      title: params.title,
      slideCount: params.slideCount,
      themeId: params.themeId,
      modelPreference,
      sourceText: params.sourceText,
      materialMode: params.materialMode,
    });
    router.push(`/editor/${deck.id}`);
  };

  return (
    <div className="min-h-[100dvh] bg-chrome">
      <HomeHeader
        activeSection={section}
        onChangeSection={setSection}
        modelPreference={modelPreference}
        onChangeModel={setModelPreference}
        onCreateBlank={handleBlank}
      />

      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 sm:hidden">
          <div className="inline-flex rounded-[6px] border border-hairline bg-recess p-0.5">
            <button
              type="button"
              onClick={() => setSection("projects")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-[4px] px-3 py-1.5 text-xs font-medium",
                section === "projects" ? "bg-surface text-ink" : "text-muted"
              )}
            >
              <FolderSimple size={14} />
              <span>Проекты</span>
            </button>
            <button
              type="button"
              onClick={() => setSection("history")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-[4px] px-3 py-1.5 text-xs font-medium",
                section === "history" ? "bg-surface text-ink" : "text-muted"
              )}
            >
              <ClockCounterClockwise size={14} />
              <span>История</span>
            </button>
          </div>
          <ModelSwitcher
            value={modelPreference}
            onChange={setModelPreference}
            compact
            layoutPrefix="mobile-home-model"
          />
        </div>

        {section === "projects" ? (
          <>
            <CreatorPanel themes={allThemes} onGenerate={handleGenerate} />
            <ProjectGrid
              hydrated={hydrated}
              presentations={presentations}
              customThemes={customThemes}
              projectSort={projectSort}
              onChangeSort={setProjectSort}
              onRename={renamePresentation}
              onDuplicate={duplicatePresentation}
              onDelete={deletePresentation}
            />
          </>
        ) : (
          <HistoryPanel
            items={activity}
            existingProjectIds={existingProjectIds}
            onClearHistory={clearActivity}
          />
        )}
      </main>
    </div>
  );
}
