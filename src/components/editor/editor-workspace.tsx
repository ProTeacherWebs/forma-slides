"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Stop,
} from "@phosphor-icons/react";
import { useWorkspaceStore } from "@/store/workspace-store";
import { BUILTIN_THEMES, resolveTheme } from "@/lib/themes/builtin-themes";
import { streamPresentationGeneration } from "@/lib/llm/sse-client";
import {
  analyzeSlideOverflow,
  ElementOverflowReport,
} from "@/lib/layout/overflow-engine";
import {
  ChartElement,
  DiagramElement,
  ImageElement,
  ProjectVersion,
  ShapeElement,
  Slide,
  SlideElement,
  TableElement,
  TextElement,
} from "@/types/presentation";
import { TopToolbar } from "@/components/editor/top-toolbar";
import { SlideRail } from "@/components/editor/slide-rail";
import { SlideRenderer } from "@/components/editor/slide-renderer";
import { FloatingTextToolbar } from "@/components/editor/floating-text-toolbar";
import { FloatingElementToolbar } from "@/components/editor/floating-element-toolbar";
import { AiScope, InspectorPanel } from "@/components/editor/inspector-panel";
import { AiDiffPreviewModal } from "@/components/editor/ai-diff-preview-modal";
import { VersionPreviewModal } from "@/components/editor/version-preview-modal";
import { ChartEditorModal } from "@/components/charts/chart-editor-modal";
import { CustomThemeModal } from "@/components/editor/custom-theme-modal";
import { DiagramEditorModal } from "@/components/editor/diagram-editor-modal";
import { ImageEditorModal } from "@/components/editor/image-editor-modal";
import { PresentOverlay } from "@/components/editor/present-overlay";

export function EditorWorkspace({ presentationId }: { presentationId: string }) {
  const hydrated = useWorkspaceStore((s) => s.hydrated);
  const presentations = useWorkspaceStore((s) => s.presentations);
  const customThemes = useWorkspaceStore((s) => s.customThemes);
  const allVersions = useWorkspaceStore((s) => s.versions);
  const historyByDeck = useWorkspaceStore((s) => s.historyByDeck);
  const modelPreference = useWorkspaceStore((s) => s.modelPreference);
  const setModelPreference = useWorkspaceStore((s) => s.setModelPreference);
  const renamePresentation = useWorkspaceStore((s) => s.renamePresentation);
  const captureHistoryCheckpoint = useWorkspaceStore((s) => s.captureHistoryCheckpoint);
  const undo = useWorkspaceStore((s) => s.undo);
  const redo = useWorkspaceStore((s) => s.redo);
  const setPresentationTheme = useWorkspaceStore((s) => s.setPresentationTheme);
  const applySlideLayout = useWorkspaceStore((s) => s.applySlideLayout);
  const updateElementStyle = useWorkspaceStore((s) => s.updateElementStyle);
  const updateTextContent = useWorkspaceStore((s) => s.updateTextContent);
  const updateElementBounds = useWorkspaceStore((s) => s.updateElementBounds);
  const updateElement = useWorkspaceStore((s) => s.updateElement);
  const addSlide = useWorkspaceStore((s) => s.addSlide);
  const duplicateSlide = useWorkspaceStore((s) => s.duplicateSlide);
  const deleteSlide = useWorkspaceStore((s) => s.deleteSlide);
  const moveSlide = useWorkspaceStore((s) => s.moveSlide);
  const addElement = useWorkspaceStore((s) => s.addElement);
  const duplicateElement = useWorkspaceStore((s) => s.duplicateElement);
  const bringElementForward = useWorkspaceStore((s) => s.bringElementForward);
  const sendElementBackward = useWorkspaceStore((s) => s.sendElementBackward);
  const deleteElement = useWorkspaceStore((s) => s.deleteElement);
  const splitTextOverflowToNextSlide = useWorkspaceStore(
    (s) => s.splitTextOverflowToNextSlide
  );
  const saveCustomTheme = useWorkspaceStore((s) => s.saveCustomTheme);
  const addCustomTheme = useWorkspaceStore((s) => s.addCustomTheme);
  const deleteCustomTheme = useWorkspaceStore((s) => s.deleteCustomTheme);
  const saveManualVersion = useWorkspaceStore((s) => s.saveManualVersion);
  const deleteVersion = useWorkspaceStore((s) => s.deleteVersion);
  const restoreVersion = useWorkspaceStore((s) => s.restoreVersion);
  const replaceSlidesWithLog = useWorkspaceStore((s) => s.replaceSlidesWithLog);
  const pendingGeneration = useWorkspaceStore((s) => s.pendingGeneration);
  const upsertStreamedSlide = useWorkspaceStore((s) => s.upsertStreamedSlide);
  const finishStreamingPresentation = useWorkspaceStore(
    (s) => s.finishStreamingPresentation
  );
  const clearPendingGeneration = useWorkspaceStore((s) => s.clearPendingGeneration);

  const deck = presentations.find((p) => p.id === presentationId);
  const deckHistory = historyByDeck[presentationId];
  const canUndo = Boolean(deckHistory && deckHistory.past.length > 0);
  const canRedo = Boolean(deckHistory && deckHistory.future.length > 0);
  const undoLabel = deckHistory?.past[deckHistory.past.length - 1]?.label;
  const redoLabel = deckHistory?.future[0]?.label;

  const [activeSlideId, setActiveSlideId] = useState<string>("");
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [editingElementId, setEditingElementId] = useState<string | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [presentOpen, setPresentOpen] = useState(false);
  const [previewVersion, setPreviewVersion] = useState<ProjectVersion | null>(null);
  const [editingChartEl, setEditingChartEl] = useState<ChartElement | null>(null);
  const [editingDiagramEl, setEditingDiagramEl] = useState<DiagramElement | null>(null);
  const [editingImageEl, setEditingImageEl] = useState<ImageElement | null>(null);
  const [themeStudioPrompt, setThemeStudioPrompt] = useState<string | null>(null);
  const [zoomOffset, setZoomOffset] = useState(1);
  const [baseScale, setBaseScale] = useState(0.65);
  const [notice, setNotice] = useState<string | null>(null);
  const [overflowMap, setOverflowMap] = useState<Record<string, ElementOverflowReport>>({});
  const [streamState, setStreamState] = useState<{
    active: boolean;
    current: number;
    total: number;
    providerLabel: string;
    usedFallback: boolean;
  } | null>(null);

  const streamAbortRef = useRef<AbortController | null>(null);
  const manualSlideSelectRef = useRef(false);
  const stoppedByUserRef = useRef(false);

  const [diffDraft, setDiffDraft] = useState<{
    instruction: string;
    scope: AiScope;
    beforeSlide: Slide;
    afterSlide: Slide;
    nextSlides: Slide[];
  } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);

  const activeSlide =
    deck?.slides.find((s) => s.id === activeSlideId) || deck?.slides[0] || null;
  const activeElement =
    activeSlide?.elements.find((e) => e.id === selectedElementId) || null;

  useEffect(() => {
    if (deck && (!activeSlideId || !deck.slides.some((s) => s.id === activeSlideId))) {
      setActiveSlideId(deck.slides[0]?.id || "");
    }
  }, [deck, activeSlideId]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const recalc = () => {
      const availW = Math.max(280, el.clientWidth - 48);
      const availH = Math.max(180, el.clientHeight - 72);
      setBaseScale(Math.min(availW / 1280, availH / 720, 0.95));
    };
    recalc();
    const observer = new ResizeObserver(recalc);
    observer.observe(el);
    return () => observer.disconnect();
  }, [hydrated, deck?.id]);

  useEffect(() => {
    if (!activeSlide) {
      setOverflowMap({});
      return;
    }
    const raf = requestAnimationFrame(() => {
      setOverflowMap(analyzeSlideOverflow(activeSlide));
    });
    return () => cancelAnimationFrame(raf);
  }, [activeSlide, deck?.themeId]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const deckIdForStream = deck?.id;
  const pendingDeckId = pendingGeneration?.presentationId;

  useEffect(() => {
    if (!deckIdForStream || pendingDeckId !== deckIdForStream) return;
    const job = useWorkspaceStore.getState().pendingGeneration;
    if (!job || job.presentationId !== deckIdForStream) return;

    const controller = new AbortController();
    streamAbortRef.current = controller;
    stoppedByUserRef.current = false;
    manualSlideSelectRef.current = false;

    const themeForJob = resolveTheme(
      job.themeId,
      useWorkspaceStore.getState().customThemes
    );

    let outlineTitle = "";
    let totalExpected = job.slideCount;
    let lastProviderLabel = "AI";

    setStreamState({
      active: true,
      current: 0,
      total: job.slideCount,
      providerLabel: "Подготовка структуры…",
      usedFallback: false,
    });

    streamPresentationGeneration({
      payload: {
        topic: job.topic,
        slideCount: job.slideCount,
        themeId: job.themeId,
        theme: themeForJob.isBuiltin ? undefined : themeForJob,
        modelPreference: job.modelPreference,
        sourceText: job.sourceText,
        materialMode: job.materialMode,
      },
      signal: controller.signal,
      onMeta: (meta) => {
        lastProviderLabel = meta.providerLabel;
        setStreamState((prev) =>
          prev
            ? {
                ...prev,
                providerLabel: meta.providerLabel,
                usedFallback: meta.usedFallback,
              }
            : prev
        );
      },
      onOutline: (outline) => {
        outlineTitle = outline.title;
        totalExpected = outline.totalSlides;
        setStreamState((prev) =>
          prev
            ? {
                ...prev,
                total: outline.totalSlides,
              }
            : prev
        );
      },
      onSlide: (evt) => {
        lastProviderLabel = evt.providerLabel || lastProviderLabel;
        upsertStreamedSlide(
          deckIdForStream,
          evt.slide,
          evt.index === 0 ? outlineTitle : undefined
        );
        if (!manualSlideSelectRef.current) {
          setActiveSlideId(evt.slide.id);
        }
        setStreamState({
          active: true,
          current: evt.index + 1,
          total: evt.totalSlides || totalExpected,
          providerLabel: lastProviderLabel,
          usedFallback: evt.usedFallback,
        });
      },
      onDone: (done) => {
        const providerNote = done.providerLabel || lastProviderLabel;
        finishStreamingPresentation(
          deckIdForStream,
          job.sourceText
            ? `Создано из текста (${done.totalSlides} сл. · ${providerNote})`
            : `Сгенерировано ${done.totalSlides} сл. · ${providerNote}`,
          job.sourceText ? "imported" : "created"
        );
        setStreamState(null);
        setNotice(
          done.usedFallback && done.fallbackReason
            ? `Готово (${done.totalSlides} сл. · ${providerNote}). Примечание: ${done.fallbackReason}`
            : `Презентация готова (${done.totalSlides} сл. · ${providerNote}).`
        );
      },
      onError: (msg) => {
        clearPendingGeneration(deckIdForStream);
        setStreamState(null);
        setNotice(`Ошибка генерации: ${msg}`);
      },
    })
      .catch((err) => {
        if (controller.signal.aborted || stoppedByUserRef.current) return;
        clearPendingGeneration(deckIdForStream);
        setStreamState(null);
        setNotice(
          err instanceof Error
            ? `Сбой генерации: ${err.message}`
            : "Не удалось завершить генерацию"
        );
      })
      .finally(() => {
        if (streamAbortRef.current === controller) {
          streamAbortRef.current = null;
        }
      });

    return () => {
      controller.abort();
    };
  }, [
    deckIdForStream,
    pendingDeckId,
    upsertStreamedSlide,
    finishStreamingPresentation,
    clearPendingGeneration,
  ]);

  const handleUndo = useCallback(() => {
    const undone = undo(presentationId);
    if (undone) {
      setNotice(`Отменено: ${undone}`);
    }
  }, [undo, presentationId]);

  const handleRedo = useCallback(() => {
    const redone = redo(presentationId);
    if (redone) {
      setNotice(`Повторено: ${redone}`);
    }
  }, [redo, presentationId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (isTextInput) return;

      const isMod = e.ctrlKey || e.metaKey;

      if (isMod && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (
        isMod &&
        (e.key.toLowerCase() === "y" ||
          (e.key.toLowerCase() === "z" && e.shiftKey))
      ) {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (!deck || !activeSlide || !activeElement) return;

      if (isMod && e.key.toLowerCase() === "d") {
        e.preventDefault();
        const cloned = duplicateElement(deck.id, activeSlide.id, activeElement.id);
        if (cloned) setSelectedElementId(cloned.id);
        return;
      }

      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        deleteElement(deck.id, activeSlide.id, activeElement.id);
        setSelectedElementId(null);
        return;
      }

      if (e.key === "Escape") {
        setSelectedElementId(null);
        setEditingElementId(null);
        return;
      }

      const step = e.shiftKey ? 16 : 4;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        updateElementBounds(deck.id, activeSlide.id, activeElement.id, {
          x: activeElement.x - step,
          y: activeElement.y,
          width: activeElement.width,
          height: activeElement.height,
        });
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        updateElementBounds(deck.id, activeSlide.id, activeElement.id, {
          x: activeElement.x + step,
          y: activeElement.y,
          width: activeElement.width,
          height: activeElement.height,
        });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        updateElementBounds(deck.id, activeSlide.id, activeElement.id, {
          x: activeElement.x,
          y: activeElement.y - step,
          width: activeElement.width,
          height: activeElement.height,
        });
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        updateElementBounds(deck.id, activeSlide.id, activeElement.id, {
          x: activeElement.x,
          y: activeElement.y + step,
          width: activeElement.width,
          height: activeElement.height,
        });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    handleUndo,
    handleRedo,
    deck,
    activeSlide,
    activeElement,
    duplicateElement,
    deleteElement,
    updateElementBounds,
  ]);

  if (!hydrated) {
    return (
      <div className="flex h-[100dvh] flex-col overflow-hidden bg-chrome">
        <div className="h-[52px] border-b border-hairline bg-surface px-4 flex items-center justify-between">
          <div className="h-5 w-48 animate-pulse rounded bg-recess" />
          <div className="h-8 w-28 animate-pulse rounded bg-recess" />
        </div>
        <div className="flex flex-1 min-h-0">
          <div className="hidden w-[216px] border-r border-hairline bg-surface p-3 space-y-3 md:block">
            <div className="aspect-video w-full animate-pulse rounded bg-recess" />
            <div className="aspect-video w-full animate-pulse rounded bg-recess" />
            <div className="aspect-video w-full animate-pulse rounded bg-recess" />
          </div>
          <div className="flex flex-1 items-center justify-center bg-recess p-8">
            <div className="aspect-video w-full max-w-3xl animate-pulse rounded-[8px] border border-hairline bg-surface" />
          </div>
          <div className="hidden w-[320px] border-l border-hairline bg-surface p-4 space-y-3 xl:block">
            <div className="h-8 w-full animate-pulse rounded bg-recess" />
            <div className="h-32 w-full animate-pulse rounded bg-recess" />
          </div>
        </div>
      </div>
    );
  }

  if (!deck || !activeSlide) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-chrome p-6 text-center">
        <h1 className="text-lg font-semibold text-ink">Презентация не найдена</h1>
        <p className="mt-1 text-sm text-muted">
          Возможно, проект был удалён или ещё не сохранён в локальном хранилище.
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex h-10 items-center rounded-[6px] bg-[var(--accent-primary)] px-4 text-sm font-medium text-white"
        >
          Вернуться на главную
        </Link>
      </div>
    );
  }

  const allThemes = [...customThemes, ...BUILTIN_THEMES];
  const theme = resolveTheme(deck.themeId, customThemes);
  const selectedText = activeElement?.type === "text" ? (activeElement as TextElement) : null;
  const deckVersions = allVersions.filter((v) => v.presentationId === deck.id);
  const effectiveScale = Math.max(0.2, baseScale * zoomOffset);
  const overflowCount = Object.keys(overflowMap).length;

  const openElementEditor = (el: SlideElement) => {
    if (el.type === "chart") setEditingChartEl(el);
    else if (el.type === "diagram") setEditingDiagramEl(el);
    else if (el.type === "image") setEditingImageEl(el);
  };

  const handlePreviewAiEdit = (scope: AiScope, instruction: string) => {
    const targetIdx = activeSlide.index;
    const nextSlides = structuredClone(deck.slides);
    const shouldTranslate = /англий|english|translate/i.test(instruction);
    const shouldShorten = /сократ|кратк|сжат/i.test(instruction);

    const mutateSlide = (s: Slide): Slide => ({
      ...s,
      elements: s.elements.map((el) => {
        if (el.type !== "text") return el;
        if (scope === "block" && el.id !== selectedElementId) return el;
        let nextContent = el.content;
        if (shouldTranslate) {
          nextContent =
            el.role === "title"
              ? `Updated Slide ${s.index + 1}: Strategic Summary`
              : "Concise English formulation prepared by AI preview.";
        } else if (shouldShorten) {
          const words = el.content.split(/\s+/);
          nextContent = words.slice(0, Math.max(4, Math.ceil(words.length * 0.65))).join(" ");
        } else {
          nextContent = `${el.content}\n(Уточнено: ${instruction.slice(0, 45)})`;
        }
        return { ...el, content: nextContent };
      }),
    });

    if (scope === "deck") {
      for (let i = 0; i < nextSlides.length; i++) {
        nextSlides[i] = mutateSlide(nextSlides[i]);
      }
    } else {
      nextSlides[targetIdx] = mutateSlide(nextSlides[targetIdx]);
    }

    setDiffDraft({
      instruction,
      scope,
      beforeSlide: activeSlide,
      afterSlide: nextSlides[targetIdx],
      nextSlides,
    });
  };

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-chrome">
      <TopToolbar
        title={deck.title}
        onRename={(next) => renamePresentation(deck.id, next)}
        canUndo={canUndo}
        canRedo={canRedo}
        undoLabel={undoLabel}
        redoLabel={redoLabel}
        onUndo={handleUndo}
        onRedo={handleRedo}
        modelPreference={modelPreference}
        onChangeModel={setModelPreference}
        onAddElement={(type) => {
          const created = addElement(deck.id, activeSlide.id, type);
          if (created) {
            setSelectedElementId(created.id);
            setEditingElementId(created.type === "text" ? created.id : null);
          }
        }}
        onPresent={() => setPresentOpen(true)}
        onToggleInspector={() => setInspectorOpen((v) => !v)}
        onNotifyExportNotice={(fmt) =>
          setNotice(
            `Экспорт в ${fmt} готов к подключению серверного генератора на Шаге 9 (без растровых скриншотов).`
          )
        }
      />

      <div className="flex min-h-0 flex-1 flex-col-reverse md:flex-row">
        <SlideRail
          slides={deck.slides}
          activeSlideId={activeSlide.id}
          theme={theme}
          streamingTotal={streamState?.active ? streamState.total : null}
          onSelectSlide={(id) => {
            manualSlideSelectRef.current = true;
            setActiveSlideId(id);
            setSelectedElementId(null);
            setEditingElementId(null);
          }}
          onAddSlide={() => {
            const added = addSlide(deck.id, activeSlide.index);
            if (added) setActiveSlideId(added.id);
          }}
          onDuplicateSlide={(id) => {
            const cloned = duplicateSlide(deck.id, id);
            if (cloned) setActiveSlideId(cloned.id);
          }}
          onDeleteSlide={(id) => deleteSlide(deck.id, id)}
          onMoveSlide={(from, to) => moveSlide(deck.id, from, to)}
        />

        {/* Center canvas */}
        <main
          ref={stageRef}
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedElementId(null);
              setEditingElementId(null);
            }
          }}
          className="relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-auto bg-recess p-4"
        >
          {streamState?.active && (
            <div className="mb-3 z-20 flex w-full max-w-[760px] flex-wrap items-center justify-between gap-3 rounded-[8px] border border-hairline bg-surface px-3.5 py-2 shadow-sm">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[var(--accent-primary)]" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-ink truncate">
                      Генерация слайдов: {streamState.current} / {streamState.total}
                    </span>
                    <span className="font-mono text-[11px] text-muted shrink-0">
                      {streamState.providerLabel}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-recess">
                    <div
                      className="h-full bg-[var(--accent-primary)] transition-all duration-300"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(8, Math.round((streamState.current / Math.max(1, streamState.total)) * 100))
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  stoppedByUserRef.current = true;
                  streamAbortRef.current?.abort();
                  finishStreamingPresentation(
                    deck.id,
                    `Генерация остановлена (${deck.slides.length} сл.)`
                  );
                  setStreamState(null);
                  setNotice("Генерация остановлена. Созданные слайды сохранены.");
                }}
                className="inline-flex h-7 items-center gap-1 rounded-[5px] border border-hairline bg-chrome px-2.5 text-[11px] font-medium text-ink hover:bg-recess cursor-pointer"
              >
                <Stop size={12} weight="fill" />
                <span>Остановить</span>
              </button>
            </div>
          )}

          {selectedText ? (
            <div className="mb-3 z-20 max-w-full">
              <FloatingTextToolbar
                element={selectedText}
                theme={theme}
                onBeforeContinuousChange={() =>
                  captureHistoryCheckpoint(deck.id, "Размер шрифта")
                }
                onUpdateStyle={(patch, recordHistory = true) =>
                  updateElementStyle(
                    deck.id,
                    activeSlide.id,
                    selectedText.id,
                    patch,
                    recordHistory
                  )
                }
                onDuplicate={() => {
                  const cloned = duplicateElement(deck.id, activeSlide.id, selectedText.id);
                  if (cloned) setSelectedElementId(cloned.id);
                }}
                onBringForward={() =>
                  bringElementForward(deck.id, activeSlide.id, selectedText.id)
                }
                onSendBackward={() =>
                  sendElementBackward(deck.id, activeSlide.id, selectedText.id)
                }
                onDelete={() => {
                  deleteElement(deck.id, activeSlide.id, selectedText.id);
                  setSelectedElementId(null);
                  setEditingElementId(null);
                }}
              />
            </div>
          ) : activeElement ? (
            <div className="mb-3 z-20 max-w-full">
              <FloatingElementToolbar
                element={activeElement}
                theme={theme}
                onEditChart={() => {
                  if (activeElement.type === "chart") setEditingChartEl(activeElement);
                }}
                onChangeChartKind={(kind) => {
                  if (activeElement.type !== "chart") return;
                  updateElement<ChartElement>(
                    deck.id,
                    activeSlide.id,
                    activeElement.id,
                    (el) => ({ ...el, chartKind: kind }),
                    "Смена типа графика"
                  );
                }}
                onAddTableRow={() => {
                  if (activeElement.type !== "table") return;
                  updateElement<TableElement>(
                    deck.id,
                    activeSlide.id,
                    activeElement.id,
                    (el) => ({
                      ...el,
                      rows: [...el.rows, el.headers.map(() => "Значение")],
                    }),
                    "Добавление строки таблицы"
                  );
                }}
                onRemoveTableRow={() => {
                  if (activeElement.type !== "table" || activeElement.rows.length <= 1) return;
                  updateElement<TableElement>(
                    deck.id,
                    activeSlide.id,
                    activeElement.id,
                    (el) => ({ ...el, rows: el.rows.slice(0, -1) }),
                    "Удаление строки таблицы"
                  );
                }}
                onAddTableCol={() => {
                  if (activeElement.type !== "table") return;
                  updateElement<TableElement>(
                    deck.id,
                    activeSlide.id,
                    activeElement.id,
                    (el) => ({
                      ...el,
                      headers: [...el.headers, `Колонка ${el.headers.length + 1}`],
                      rows: el.rows.map((r) => [...r, "—"]),
                    }),
                    "Добавление колонки таблицы"
                  );
                }}
                onRemoveTableCol={() => {
                  if (activeElement.type !== "table" || activeElement.headers.length <= 1) return;
                  updateElement<TableElement>(
                    deck.id,
                    activeSlide.id,
                    activeElement.id,
                    (el) => ({
                      ...el,
                      headers: el.headers.slice(0, -1),
                      rows: el.rows.map((r) => r.slice(0, -1)),
                    }),
                    "Удаление колонки таблицы"
                  );
                }}
                onEditDiagram={() => {
                  if (activeElement.type === "diagram") setEditingDiagramEl(activeElement);
                }}
                onEditImage={() => {
                  if (activeElement.type === "image") setEditingImageEl(activeElement);
                }}
                onUpdateShape={(patch) => {
                  if (activeElement.type !== "shape") return;
                  updateElement<ShapeElement>(
                    deck.id,
                    activeSlide.id,
                    activeElement.id,
                    (el) => ({ ...el, ...patch }),
                    "Изменение фигуры"
                  );
                }}
                onDuplicate={() => {
                  const cloned = duplicateElement(deck.id, activeSlide.id, activeElement.id);
                  if (cloned) setSelectedElementId(cloned.id);
                }}
                onBringForward={() =>
                  bringElementForward(deck.id, activeSlide.id, activeElement.id)
                }
                onSendBackward={() =>
                  sendElementBackward(deck.id, activeSlide.id, activeElement.id)
                }
                onDelete={() => {
                  deleteElement(deck.id, activeSlide.id, activeElement.id);
                  setSelectedElementId(null);
                }}
              />
            </div>
          ) : null}

          <motion.div
            key={streamState?.active ? activeSlide.id : "static-stage"}
            initial={streamState?.active ? { opacity: 0.65, y: 10 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-visible rounded-[8px] border border-hairline bg-surface"
            style={{
              width: 1280 * effectiveScale,
              height: 720 * effectiveScale,
              boxShadow: "var(--shadow-floating)",
            }}
          >
            <div
              className="origin-top-left"
              style={{
                width: 1280,
                height: 720,
                transform: `scale(${effectiveScale})`,
              }}
            >
              <SlideRenderer
                slide={activeSlide}
                theme={theme}
                scale={effectiveScale}
                interactive
                selectedElementId={selectedElementId}
                editingElementId={editingElementId}
                overflowMap={overflowMap}
                onSelectElement={(id) => {
                  setSelectedElementId(id);
                  if (id !== editingElementId) setEditingElementId(null);
                }}
                onStartEditText={(id) => setEditingElementId(id)}
                onChangeText={(id, val) => updateTextContent(deck.id, activeSlide.id, id, val)}
                onStopEditText={() => setEditingElementId(null)}
                onUpdateTable={(elId, nextTable) =>
                  updateElement<TableElement>(
                    deck.id,
                    activeSlide.id,
                    elId,
                    () => nextTable,
                    "Редактирование таблицы"
                  )
                }
                onOpenElementEditor={openElementEditor}
                onCommitBounds={(elId, bounds) =>
                  updateElementBounds(deck.id, activeSlide.id, elId, bounds)
                }
                onAutoFitOverflow={(elId, fitFontSize) => {
                  updateElementStyle(deck.id, activeSlide.id, elId, {
                    fontSize: fitFontSize,
                  });
                  setNotice(`Размер шрифта адаптирован до ${fitFontSize}px.`);
                }}
                onApplySuggestedLayout={(layoutId) => {
                  applySlideLayout(deck.id, activeSlide.id, layoutId);
                  setSelectedElementId(null);
                  setNotice("Применена более вместительная композиция макета.");
                }}
                onSplitOverflow={(elId, keptText, overflowText) => {
                  const created = splitTextOverflowToNextSlide(
                    deck.id,
                    activeSlide.id,
                    elId,
                    keptText,
                    overflowText
                  );
                  if (created) {
                    setActiveSlideId(created.id);
                    setSelectedElementId(null);
                    setNotice("Избыток текста перенесён на следующий слайд.");
                  }
                }}
              />
            </div>
          </motion.div>

          {/* Bottom status bar */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-3 rounded-[6px] border border-hairline bg-surface px-3 py-1 text-xs text-muted">
            <span className="font-mono">
              Слайд {activeSlide.index + 1} / {deck.slides.length}
            </span>
            <span className="h-3 w-px bg-hairline" />
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Уменьшить масштаб"
                onClick={(e) => {
                  e.stopPropagation();
                  setZoomOffset((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))));
                }}
                className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] hover:bg-recess hover:text-ink cursor-pointer"
              >
                <MagnifyingGlassMinus size={13} />
              </button>
              <span className="w-11 text-center font-mono text-[11px] text-ink">
                {Math.round(effectiveScale * 100)}%
              </span>
              <button
                type="button"
                aria-label="Увеличить масштаб"
                onClick={(e) => {
                  e.stopPropagation();
                  setZoomOffset((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))));
                }}
                className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] hover:bg-recess hover:text-ink cursor-pointer"
              >
                <MagnifyingGlassPlus size={13} />
              </button>
            </div>
            {overflowCount > 0 ? (
              <span className="font-medium text-[var(--status-warning)]">
                · Переполнение: {overflowCount} блок(а)
              </span>
            ) : (
              <span className="hidden sm:inline text-[11px]">
                · Двойной клик по графику, схеме или фото открывает редактор
              </span>
            )}
          </div>

          {notice && (
            <div
              role="status"
              className="fixed right-4 bottom-4 z-40 rounded-[8px] border border-hairline bg-surface px-3.5 py-2.5 text-xs font-medium text-ink"
              style={{ boxShadow: "var(--shadow-popover)" }}
            >
              {notice}
            </div>
          )}
        </main>

        <InspectorPanel
          open={inspectorOpen}
          onClose={() => setInspectorOpen(false)}
          activeSlide={activeSlide}
          hasSelectedElement={Boolean(selectedElementId)}
          currentThemeId={deck.themeId}
          themes={allThemes}
          versions={deckVersions}
          modelPreference={modelPreference}
          onSelectLayout={(layoutId) => applySlideLayout(deck.id, activeSlide.id, layoutId)}
          onSelectTheme={(themeId) => {
            const res = setPresentationTheme(deck.id, themeId);
            if (!res) return;
            setNotice(
              res.adaptedCount > 0
                ? `Применён стиль «${res.themeName}» · шрифт адаптирован в ${res.adaptedCount} блок(ах).`
                : `Применён стиль «${res.themeName}».`
            );
          }}
          onCreateCustomTheme={async (prompt) => {
            setNotice("Создаём стиль оформления…");
            try {
              const res = await fetch("/api/ai/theme", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ prompt, modelPreference }),
              });
              if (res.ok) {
                const data = (await res.json()) as {
                  theme: import("@/types/presentation").ThemeDefinition;
                  providerLabel?: string;
                };
                const saved = saveCustomTheme(data.theme);
                const applied = setPresentationTheme(deck.id, saved.id);
                setNotice(
                  applied && applied.adaptedCount > 0
                    ? `Стиль «${saved.name}» (${data.providerLabel || "AI"}, WCAG AA) · адаптировано блоков: ${applied.adaptedCount}.`
                    : `Создан и применён стиль «${saved.name}» (${data.providerLabel || "AI"}, WCAG AA).`
                );
                return;
              }
            } catch {
              // Fallback below
            }
            const created = addCustomTheme(prompt);
            const applied = setPresentationTheme(deck.id, created.id);
            setNotice(
              applied && applied.adaptedCount > 0
                ? `Создан стиль «${created.name}» (WCAG AA) · адаптировано блоков: ${applied.adaptedCount}.`
                : `Создан и применён стиль «${created.name}» с контролем контраста WCAG AA.`
            );
          }}
          onOpenThemeStudio={(initialPrompt) => setThemeStudioPrompt(initialPrompt)}
          onDeleteCustomTheme={(themeId) => {
            deleteCustomTheme(themeId);
            setNotice("Пользовательский стиль удалён.");
          }}
          onPreviewAiEdit={handlePreviewAiEdit}
          onSaveManualVersion={(label) => {
            saveManualVersion(deck.id, label);
            setNotice("Контрольная точка сохранена.");
          }}
          onPreviewVersion={(ver) => setPreviewVersion(ver)}
          onRestoreVersion={(verId) => {
            restoreVersion(verId);
            setNotice("Выбранная версия восстановлена.");
          }}
          onDeleteVersion={(verId) => deleteVersion(verId)}
        />
      </div>

      <AiDiffPreviewModal
        open={Boolean(diffDraft)}
        instruction={diffDraft?.instruction || ""}
        scopeLabel={
          diffDraft?.scope === "block"
            ? "Выделенный блок"
            : diffDraft?.scope === "deck"
              ? "Вся презентация"
              : "Текущий слайд"
        }
        providerLabel={
          modelPreference === "gemini"
            ? "Gemini Hydrogen"
            : modelPreference === "groq"
              ? "Groq GPT"
              : diffDraft?.scope === "deck"
                ? "Auto → Gemini Hydrogen"
                : "Auto → Groq GPT"
        }
        beforeSlide={diffDraft?.beforeSlide || activeSlide}
        afterSlide={diffDraft?.afterSlide || activeSlide}
        theme={theme}
        affectedCount={diffDraft?.scope === "deck" ? deck.slides.length : 1}
        onCancel={() => setDiffDraft(null)}
        onConfirm={() => {
          if (!diffDraft) return;
          replaceSlidesWithLog(
            deck.id,
            diffDraft.nextSlides,
            `AI-правка (${diffDraft.scope}): ${diffDraft.instruction}`
          );
          setDiffDraft(null);
          setNotice("Изменения применены. Вся операция откатывается одним Undo (Ctrl+Z).");
        }}
      />

      <ChartEditorModal
        element={editingChartEl}
        theme={theme}
        onSave={(nextChart) => {
          updateElement<ChartElement>(
            deck.id,
            activeSlide.id,
            nextChart.id,
            () => nextChart,
            "Редактирование данных диаграммы"
          );
          setNotice("Данные диаграммы обновлены.");
        }}
        onClose={() => setEditingChartEl(null)}
      />

      <DiagramEditorModal
        element={editingDiagramEl}
        theme={theme}
        onSave={(nextDiagram) => {
          updateElement<DiagramElement>(
            deck.id,
            activeSlide.id,
            nextDiagram.id,
            () => nextDiagram,
            "Редактирование блок-схемы"
          );
          setNotice("Схема обновлена.");
        }}
        onClose={() => setEditingDiagramEl(null)}
      />

      <ImageEditorModal
        element={editingImageEl}
        onSave={(nextImage) => {
          updateElement<ImageElement>(
            deck.id,
            activeSlide.id,
            nextImage.id,
            () => nextImage,
            "Настройка изображения"
          );
          setNotice("Изображение обновлено.");
        }}
        onClose={() => setEditingImageEl(null)}
      />

      <VersionPreviewModal
        version={previewVersion}
        customThemes={customThemes}
        onRestore={(verId) => {
          restoreVersion(verId);
          setNotice("Выбранная версия восстановлена.");
        }}
        onClose={() => setPreviewVersion(null)}
      />

      {themeStudioPrompt !== null && (
        <CustomThemeModal
          key={themeStudioPrompt}
          open
          initialPrompt={themeStudioPrompt}
          previewSlide={activeSlide}
          currentTheme={theme}
          modelPreference={modelPreference}
          onClose={() => setThemeStudioPrompt(null)}
          onSaveAndApply={(newTheme) => {
            const saved = saveCustomTheme(newTheme);
            const res = setPresentationTheme(deck.id, saved.id);
            setThemeStudioPrompt(null);
            setNotice(
              res && res.adaptedCount > 0
                ? `Стиль «${saved.name}» сохранён · адаптировано блоков: ${res.adaptedCount}.`
                : `Стиль «${saved.name}» сохранён и применён.`
            );
          }}
        />
      )}

      <PresentOverlay
        open={presentOpen}
        slides={deck.slides}
        initialIndex={activeSlide.index}
        theme={theme}
        onClose={() => setPresentOpen(false)}
      />
    </div>
  );
}
