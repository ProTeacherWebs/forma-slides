"use client";

import { create } from "zustand";
import {
  ActivityAction,
  ActivityLogItem,
  ElementType,
  ModelPreference,
  Presentation,
  ProjectVersion,
  Slide,
  SlideElement,
  SlideLayoutId,
  TextElement,
  ThemeDefinition,
} from "@/types/presentation";
import { buildGeneratedMockDeck } from "@/lib/mock/mock-presentations";
import { BUILTIN_THEMES, normalizeTheme, resolveTheme } from "@/lib/themes/builtin-themes";
import { applyThemeToSlides } from "@/lib/themes/apply-theme";
import { auditAndFixThemeContrast } from "@/lib/themes/contrast-checker";
import { generateThemeFromPrompt } from "@/lib/themes/theme-generator";
import { reflowSlideToLayout } from "@/lib/layout/layout-catalog";
import {
  addActivityToDb,
  clearActivityFromDb,
  deleteCustomThemeFromDb,
  deletePresentationFromDb,
  deleteVersionFromDb,
  loadAllWorkspaceData,
  saveCustomThemeToDb,
  savePresentationToDb,
  saveVersionToDb,
} from "@/lib/db/forma-db";
import {
  ProjectSortOption,
  readUiPrefs,
  writeUiPrefs,
} from "@/lib/storage/ui-prefs";
import { generateId } from "@/lib/utils";

const MAX_HISTORY_STEPS = 50;

export interface DeckSnapshot {
  slides: Slide[];
  themeId: string;
  label: string;
}

export interface DeckHistory {
  past: DeckSnapshot[];
  future: DeckSnapshot[];
}

export interface PendingGenerationJob {
  presentationId: string;
  topic: string;
  slideCount: number;
  themeId: string;
  modelPreference: ModelPreference;
  sourceText?: string;
  materialMode?: "rework" | "preserve";
}

interface WorkspaceState {
  hydrated: boolean;
  hydrating: boolean;
  presentations: Presentation[];
  customThemes: ThemeDefinition[];
  versions: ProjectVersion[];
  activity: ActivityLogItem[];
  modelPreference: ModelPreference;
  projectSort: ProjectSortOption;
  historyByDeck: Record<string, DeckHistory>;
  pendingGeneration: PendingGenerationJob | null;

  hydrate: () => Promise<void>;
  setModelPreference: (pref: ModelPreference) => void;
  setProjectSort: (sort: ProjectSortOption) => void;

  createBlankPresentation: (themeId?: string) => Presentation;
  createMockPresentation: (params: {
    title: string;
    slideCount: number;
    themeId: string;
    sourceLabel?: string;
  }) => Presentation;
  startStreamingPresentation: (
    params: Omit<PendingGenerationJob, "presentationId"> & { title?: string }
  ) => Presentation;
  upsertStreamedSlide: (
    presentationId: string,
    slide: Slide,
    deckTitle?: string
  ) => void;
  finishStreamingPresentation: (
    presentationId: string,
    summary: string,
    action?: ActivityAction
  ) => void;
  clearPendingGeneration: (presentationId?: string) => void;
  renamePresentation: (id: string, title: string) => void;
  duplicatePresentation: (id: string) => Presentation | null;
  deletePresentation: (id: string) => void;

  captureHistoryCheckpoint: (presentationId: string, label: string) => void;
  undo: (presentationId: string) => string | null;
  redo: (presentationId: string) => string | null;

  setPresentationTheme: (
    presentationId: string,
    themeId: string
  ) => { themeName: string; adaptedCount: number } | null;
  applySlideLayout: (presentationId: string, slideId: string, layoutId: SlideLayoutId) => void;
  updateElementStyle: (
    presentationId: string,
    slideId: string,
    elementId: string,
    patch: Partial<TextElement["style"]>,
    recordHistory?: boolean
  ) => void;
  updateTextContent: (
    presentationId: string,
    slideId: string,
    elementId: string,
    content: string
  ) => void;
  updateElementBounds: (
    presentationId: string,
    slideId: string,
    elementId: string,
    bounds: { x: number; y: number; width: number; height: number },
    label?: string
  ) => void;
  updateElement: <T extends SlideElement>(
    presentationId: string,
    slideId: string,
    elementId: string,
    updater: (el: T) => T,
    label?: string
  ) => void;
  addSlide: (presentationId: string, afterIndex?: number) => Slide | null;
  duplicateSlide: (presentationId: string, slideId: string) => Slide | null;
  deleteSlide: (presentationId: string, slideId: string) => void;
  moveSlide: (presentationId: string, fromIndex: number, toIndex: number) => void;
  addElement: (presentationId: string, slideId: string, type: ElementType) => SlideElement | null;
  duplicateElement: (
    presentationId: string,
    slideId: string,
    elementId: string
  ) => SlideElement | null;
  bringElementForward: (presentationId: string, slideId: string, elementId: string) => void;
  sendElementBackward: (presentationId: string, slideId: string, elementId: string) => void;
  deleteElement: (presentationId: string, slideId: string, elementId: string) => void;
  splitTextOverflowToNextSlide: (
    presentationId: string,
    slideId: string,
    elementId: string,
    keptText: string,
    overflowText: string
  ) => Slide | null;

  saveCustomTheme: (theme: ThemeDefinition) => ThemeDefinition;
  addCustomTheme: (prompt: string, name?: string) => ThemeDefinition;
  deleteCustomTheme: (themeId: string) => void;

  saveManualVersion: (presentationId: string, label: string) => void;
  deleteVersion: (versionId: string) => void;
  restoreVersion: (versionId: string) => void;
  replaceSlidesWithLog: (
    presentationId: string,
    nextSlides: Slide[],
    summary: string,
    action?: ActivityAction
  ) => void;
  clearActivity: () => void;
}

function persistAsync(fn: () => Promise<void>) {
  fn().catch((err) => console.warn("IndexedDB persistence error:", err));
}

function createActivityItem(
  item: Omit<ActivityLogItem, "id" | "createdAt">
): ActivityLogItem {
  return {
    ...item,
    id: generateId("act"),
    createdAt: Date.now(),
  };
}

function pushSnapshotToHistory(
  historyByDeck: Record<string, DeckHistory>,
  deck: Presentation,
  label: string
): Record<string, DeckHistory> {
  const prev = historyByDeck[deck.id] || { past: [], future: [] };
  const snap: DeckSnapshot = {
    slides: structuredClone(deck.slides),
    themeId: deck.themeId,
    label,
  };
  const nextPast = [...prev.past, snap].slice(-MAX_HISTORY_STEPS);
  return {
    ...historyByDeck,
    [deck.id]: {
      past: nextPast,
      future: [],
    },
  };
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  hydrated: false,
  hydrating: false,
  presentations: [],
  customThemes: [],
  versions: [],
  activity: [],
  modelPreference: "auto",
  projectSort: "updatedDesc",
  historyByDeck: {},
  pendingGeneration: null,

  hydrate: async () => {
    if (get().hydrated || get().hydrating) return;
    set({ hydrating: true });
    try {
      const prefs = readUiPrefs();
      const data = await loadAllWorkspaceData();
      set({
        presentations: data.presentations,
        customThemes: data.customThemes,
        versions: data.versions,
        activity: data.activity,
        modelPreference: prefs.modelPreference,
        projectSort: prefs.projectSort,
        hydrated: true,
        hydrating: false,
      });
    } catch (err) {
      console.warn("Workspace hydrate failed:", err);
      set({ hydrated: true, hydrating: false });
    }
  },

  setModelPreference: (modelPreference) => {
    writeUiPrefs({ modelPreference });
    set({ modelPreference });
  },

  setProjectSort: (projectSort) => {
    writeUiPrefs({ projectSort });
    set({ projectSort });
  },

  createBlankPresentation: (themeId = "swiss-editorial") => {
    const theme = resolveTheme(themeId, get().customThemes);
    const deck = buildGeneratedMockDeck({
      title: "Новая презентация",
      slideCount: 3,
      theme,
    });
    const act = createActivityItem({
      presentationId: deck.id,
      presentationTitle: deck.title,
      action: "created",
      summary: `Создан пустой проект в стиле ${theme.name}`,
    });

    set((state) => ({
      presentations: [deck, ...state.presentations],
      activity: [act, ...state.activity],
    }));
    persistAsync(async () => {
      await savePresentationToDb(deck);
      await addActivityToDb(act);
    });
    return deck;
  },

  createMockPresentation: ({ title, slideCount, themeId, sourceLabel }) => {
    const theme = resolveTheme(themeId, get().customThemes);
    const deck = buildGeneratedMockDeck({ title, slideCount, theme });
    const act = createActivityItem({
      presentationId: deck.id,
      presentationTitle: deck.title,
      action: sourceLabel ? "imported" : "created",
      summary: sourceLabel
        ? `Создано из материала «${sourceLabel}» (${slideCount} слайдов)`
        : `Создана презентация (${slideCount} слайдов, стиль ${theme.name})`,
    });

    set((state) => ({
      presentations: [deck, ...state.presentations],
      activity: [act, ...state.activity],
    }));
    persistAsync(async () => {
      await savePresentationToDb(deck);
      await addActivityToDb(act);
    });
    return deck;
  },

  startStreamingPresentation: (params) => {
    const theme = resolveTheme(params.themeId, get().customThemes);
    const title = params.title?.trim() || params.topic.trim().slice(0, 72) || "Новая презентация";
    const starter = buildGeneratedMockDeck({
      title,
      slideCount: 3,
      theme,
    });
    const deck: Presentation = {
      ...starter,
      slides: [starter.slides[0]],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const job: PendingGenerationJob = {
      presentationId: deck.id,
      topic: params.topic,
      slideCount: params.slideCount,
      themeId: theme.id,
      modelPreference: params.modelPreference,
      sourceText: params.sourceText,
      materialMode: params.materialMode,
    };

    set((state) => ({
      presentations: [deck, ...state.presentations],
      pendingGeneration: job,
    }));
    persistAsync(() => savePresentationToDb(deck));
    return deck;
  },

  upsertStreamedSlide: (presentationId, slide, deckTitle) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck) return;

    const existingIdx = deck.slides.findIndex((s) => s.index === slide.index);
    const nextSlides =
      existingIdx >= 0
        ? deck.slides.map((s, idx) => (idx === existingIdx ? slide : s))
        : [...deck.slides, slide];
    nextSlides.sort((a, b) => a.index - b.index);

    const nextDeck: Presentation = {
      ...deck,
      title: deckTitle && deckTitle.trim() ? deckTitle.trim() : deck.title,
      slides: nextSlides,
      updatedAt: Date.now(),
    };

    set((state) => ({
      presentations: state.presentations.map((p) =>
        p.id === presentationId ? nextDeck : p
      ),
    }));
    persistAsync(() => savePresentationToDb(nextDeck));
  },

  finishStreamingPresentation: (presentationId, summary, action = "created") => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck) {
      set((state) => ({
        pendingGeneration:
          state.pendingGeneration?.presentationId === presentationId
            ? null
            : state.pendingGeneration,
      }));
      return;
    }

    const act = createActivityItem({
      presentationId: deck.id,
      presentationTitle: deck.title,
      action,
      summary,
    });

    set((state) => ({
      pendingGeneration:
        state.pendingGeneration?.presentationId === presentationId
          ? null
          : state.pendingGeneration,
      activity: [act, ...state.activity],
    }));
    persistAsync(async () => {
      await savePresentationToDb(deck);
      await addActivityToDb(act);
    });
  },

  clearPendingGeneration: (presentationId) => {
    set((state) => ({
      pendingGeneration:
        !presentationId ||
        state.pendingGeneration?.presentationId === presentationId
          ? null
          : state.pendingGeneration,
    }));
  },

  renamePresentation: (id, title) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const target = get().presentations.find((p) => p.id === id);
    if (!target || target.title === trimmed) return;

    const updated: Presentation = { ...target, title: trimmed, updatedAt: Date.now() };
    const act = createActivityItem({
      presentationId: id,
      presentationTitle: trimmed,
      action: "renamed",
      summary: `Презентация переименована в «${trimmed}»`,
    });

    set((state) => ({
      presentations: state.presentations.map((p) => (p.id === id ? updated : p)),
      activity: [act, ...state.activity],
    }));
    persistAsync(async () => {
      await savePresentationToDb(updated);
      await addActivityToDb(act);
    });
  },

  duplicatePresentation: (id) => {
    const source = get().presentations.find((p) => p.id === id);
    if (!source) return null;
    const copy: Presentation = {
      ...structuredClone(source),
      id: generateId("deck"),
      title: `${source.title} (копия)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const act = createActivityItem({
      presentationId: copy.id,
      presentationTitle: copy.title,
      action: "created",
      summary: `Создана копия проекта «${source.title}»`,
    });

    set((state) => ({
      presentations: [copy, ...state.presentations],
      activity: [act, ...state.activity],
    }));
    persistAsync(async () => {
      await savePresentationToDb(copy);
      await addActivityToDb(act);
    });
    return copy;
  },

  deletePresentation: (id) => {
    set((state) => {
      const nextHistory = { ...state.historyByDeck };
      delete nextHistory[id];
      return {
        presentations: state.presentations.filter((p) => p.id !== id),
        versions: state.versions.filter((v) => v.presentationId !== id),
        historyByDeck: nextHistory,
      };
    });
    persistAsync(() => deletePresentationFromDb(id));
  },

  captureHistoryCheckpoint: (presentationId, label) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck) return;
    set((state) => ({
      historyByDeck: pushSnapshotToHistory(state.historyByDeck, deck, label),
    }));
  },

  undo: (presentationId) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    const hist = get().historyByDeck[presentationId];
    if (!deck || !hist || hist.past.length === 0) return null;

    const targetSnap = hist.past[hist.past.length - 1];
    const nextPast = hist.past.slice(0, -1);
    const redoSnap: DeckSnapshot = {
      slides: structuredClone(deck.slides),
      themeId: deck.themeId,
      label: targetSnap.label,
    };
    const nextDeck: Presentation = {
      ...deck,
      slides: structuredClone(targetSnap.slides),
      themeId: targetSnap.themeId,
      updatedAt: Date.now(),
    };

    set((state) => ({
      presentations: state.presentations.map((p) =>
        p.id === presentationId ? nextDeck : p
      ),
      historyByDeck: {
        ...state.historyByDeck,
        [presentationId]: {
          past: nextPast,
          future: [redoSnap, ...state.historyByDeck[presentationId].future].slice(
            0,
            MAX_HISTORY_STEPS
          ),
        },
      },
    }));
    persistAsync(() => savePresentationToDb(nextDeck));
    return targetSnap.label;
  },

  redo: (presentationId) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    const hist = get().historyByDeck[presentationId];
    if (!deck || !hist || hist.future.length === 0) return null;

    const targetSnap = hist.future[0];
    const nextFuture = hist.future.slice(1);
    const undoSnap: DeckSnapshot = {
      slides: structuredClone(deck.slides),
      themeId: deck.themeId,
      label: targetSnap.label,
    };
    const nextDeck: Presentation = {
      ...deck,
      slides: structuredClone(targetSnap.slides),
      themeId: targetSnap.themeId,
      updatedAt: Date.now(),
    };

    set((state) => ({
      presentations: state.presentations.map((p) =>
        p.id === presentationId ? nextDeck : p
      ),
      historyByDeck: {
        ...state.historyByDeck,
        [presentationId]: {
          past: [...state.historyByDeck[presentationId].past, undoSnap].slice(
            -MAX_HISTORY_STEPS
          ),
          future: nextFuture,
        },
      },
    }));
    persistAsync(() => savePresentationToDb(nextDeck));
    return targetSnap.label;
  },

  setPresentationTheme: (presentationId, themeId) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck) return null;
    const prevTheme = resolveTheme(deck.themeId, get().customThemes);
    const nextTheme = resolveTheme(themeId, get().customThemes);

    const { slides, adaptedCount } = applyThemeToSlides(
      deck.slides,
      prevTheme,
      nextTheme
    );

    const nextDeck: Presentation = {
      ...deck,
      themeId: nextTheme.id,
      slides,
      updatedAt: Date.now(),
    };

    set((state) => ({
      historyByDeck: pushSnapshotToHistory(
        state.historyByDeck,
        deck,
        `Смена стиля: ${nextTheme.name}`
      ),
      presentations: state.presentations.map((p) =>
        p.id === presentationId ? nextDeck : p
      ),
    }));
    persistAsync(() => savePresentationToDb(nextDeck));
    return { themeName: nextTheme.name, adaptedCount };
  },

  applySlideLayout: (presentationId, slideId, layoutId) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck) return;
    const theme = resolveTheme(deck.themeId, get().customThemes);
    const nextDeck: Presentation = {
      ...deck,
      updatedAt: Date.now(),
      slides: deck.slides.map((s) =>
        s.id === slideId ? reflowSlideToLayout(s, layoutId, theme) : s
      ),
    };

    set((state) => ({
      historyByDeck: pushSnapshotToHistory(state.historyByDeck, deck, "Смена макета слайда"),
      presentations: state.presentations.map((p) =>
        p.id === presentationId ? nextDeck : p
      ),
    }));
    persistAsync(() => savePresentationToDb(nextDeck));
  },

  updateElementStyle: (presentationId, slideId, elementId, patch, recordHistory = true) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck) return;

    const nextDeck: Presentation = {
      ...deck,
      updatedAt: Date.now(),
      slides: deck.slides.map((slide) => {
        if (slide.id !== slideId) return slide;
        return {
          ...slide,
          elements: slide.elements.map((el) =>
            el.id === elementId && el.type === "text"
              ? { ...el, style: { ...el.style, ...patch } }
              : el
          ),
        };
      }),
    };

    set((state) => ({
      historyByDeck: recordHistory
        ? pushSnapshotToHistory(state.historyByDeck, deck, "Форматирование текста")
        : state.historyByDeck,
      presentations: state.presentations.map((p) =>
        p.id === presentationId ? nextDeck : p
      ),
    }));
    persistAsync(() => savePresentationToDb(nextDeck));
  },

  updateTextContent: (presentationId, slideId, elementId, content) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck) return;
    const slide = deck.slides.find((s) => s.id === slideId);
    const el = slide?.elements.find((e) => e.id === elementId);
    if (el && el.type === "text" && el.content === content) return;

    const nextDeck: Presentation = {
      ...deck,
      updatedAt: Date.now(),
      slides: deck.slides.map((s) => {
        if (s.id !== slideId) return s;
        return {
          ...s,
          elements: s.elements.map((item) =>
            item.id === elementId && item.type === "text" ? { ...item, content } : item
          ),
        };
      }),
    };

    set((state) => ({
      historyByDeck: pushSnapshotToHistory(state.historyByDeck, deck, "Правка текста"),
      presentations: state.presentations.map((p) =>
        p.id === presentationId ? nextDeck : p
      ),
    }));
    persistAsync(() => savePresentationToDb(nextDeck));
  },

  updateElementBounds: (
    presentationId,
    slideId,
    elementId,
    bounds,
    label = "Перемещение или размер блока"
  ) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck) return;
    const slide = deck.slides.find((s) => s.id === slideId);
    const el = slide?.elements.find((e) => e.id === elementId);
    if (!el) return;

    const nx = Math.round(bounds.x);
    const ny = Math.round(bounds.y);
    const nw = Math.max(80, Math.round(bounds.width));
    const nh = Math.max(36, Math.round(bounds.height));
    if (el.x === nx && el.y === ny && el.width === nw && el.height === nh) return;

    const nextDeck: Presentation = {
      ...deck,
      updatedAt: Date.now(),
      slides: deck.slides.map((s) => {
        if (s.id !== slideId) return s;
        return {
          ...s,
          elements: s.elements.map((item) =>
            item.id === elementId
              ? { ...item, x: nx, y: ny, width: nw, height: nh }
              : item
          ),
        };
      }),
    };

    set((state) => ({
      historyByDeck: pushSnapshotToHistory(state.historyByDeck, deck, label),
      presentations: state.presentations.map((p) =>
        p.id === presentationId ? nextDeck : p
      ),
    }));
    persistAsync(() => savePresentationToDb(nextDeck));
  },

  updateElement: (
    presentationId,
    slideId,
    elementId,
    updater,
    label = "Обновление блока"
  ) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck) return;

    const nextDeck: Presentation = {
      ...deck,
      updatedAt: Date.now(),
      slides: deck.slides.map((s) => {
        if (s.id !== slideId) return s;
        return {
          ...s,
          elements: s.elements.map((item) =>
            item.id === elementId
              ? updater(structuredClone(item) as never)
              : item
          ),
        };
      }),
    };

    set((state) => ({
      historyByDeck: pushSnapshotToHistory(state.historyByDeck, deck, label),
      presentations: state.presentations.map((p) =>
        p.id === presentationId ? nextDeck : p
      ),
    }));
    persistAsync(() => savePresentationToDb(nextDeck));
  },

  addSlide: (presentationId, afterIndex) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck) return null;
    const theme = resolveTheme(deck.themeId, get().customThemes);
    const insertAt = afterIndex !== undefined ? afterIndex + 1 : deck.slides.length;
    const newSlide: Slide = {
      id: generateId("slide"),
      index: insertAt,
      layoutId: "two_columns",
      elements: [
        {
          id: generateId("el"),
          type: "text",
          role: "title",
          content: "Новый слайд",
          x: 80,
          y: 64,
          width: 1120,
          height: 70,
          zIndex: 2,
          style: {
            fontFamily: theme.typography.displayFontVar,
            fontSize: 42,
            fontWeight: 700,
            fontStyle: "normal",
            textDecoration: "none",
            color: theme.palette.textPrimary,
            textAlign: "left",
            lineHeight: 1.15,
          },
        },
        {
          id: generateId("el"),
          type: "text",
          role: "body",
          content: "Нажмите на блок, чтобы добавить тезисы или перетащить элементы.",
          x: 80,
          y: 180,
          width: 1120,
          height: 400,
          zIndex: 2,
          style: {
            fontFamily: theme.typography.bodyFontVar,
            fontSize: 22,
            fontWeight: 400,
            fontStyle: "normal",
            textDecoration: "none",
            color: theme.palette.textSecondary,
            textAlign: "left",
            lineHeight: 1.5,
          },
        },
      ],
    };

    const copy = [...deck.slides];
    copy.splice(insertAt, 0, newSlide);
    const nextDeck: Presentation = {
      ...deck,
      updatedAt: Date.now(),
      slides: copy.map((s, idx) => ({ ...s, index: idx })),
    };

    set((state) => ({
      historyByDeck: pushSnapshotToHistory(state.historyByDeck, deck, "Добавление слайда"),
      presentations: state.presentations.map((p) =>
        p.id === presentationId ? nextDeck : p
      ),
    }));
    persistAsync(() => savePresentationToDb(nextDeck));
    return newSlide;
  },

  duplicateSlide: (presentationId, slideId) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck) return null;
    const idx = deck.slides.findIndex((s) => s.id === slideId);
    if (idx === -1) return null;
    const source = deck.slides[idx];
    const clone: Slide = {
      ...structuredClone(source),
      id: generateId("slide"),
      elements: source.elements.map((el) => ({ ...structuredClone(el), id: generateId("el") })),
    };

    const copy = [...deck.slides];
    copy.splice(idx + 1, 0, clone);
    const nextDeck: Presentation = {
      ...deck,
      updatedAt: Date.now(),
      slides: copy.map((s, i) => ({ ...s, index: i })),
    };

    set((state) => ({
      historyByDeck: pushSnapshotToHistory(state.historyByDeck, deck, "Дублирование слайда"),
      presentations: state.presentations.map((p) =>
        p.id === presentationId ? nextDeck : p
      ),
    }));
    persistAsync(() => savePresentationToDb(nextDeck));
    return clone;
  },

  deleteSlide: (presentationId, slideId) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck || deck.slides.length <= 1) return;
    const filtered = deck.slides.filter((s) => s.id !== slideId);
    const nextDeck: Presentation = {
      ...deck,
      updatedAt: Date.now(),
      slides: filtered.map((s, idx) => ({ ...s, index: idx })),
    };

    set((state) => ({
      historyByDeck: pushSnapshotToHistory(state.historyByDeck, deck, "Удаление слайда"),
      presentations: state.presentations.map((p) =>
        p.id === presentationId ? nextDeck : p
      ),
    }));
    persistAsync(() => savePresentationToDb(nextDeck));
  },

  moveSlide: (presentationId, fromIndex, toIndex) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck) return;
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= deck.slides.length ||
      toIndex >= deck.slides.length ||
      fromIndex === toIndex
    ) {
      return;
    }

    const copy = [...deck.slides];
    const [moved] = copy.splice(fromIndex, 1);
    copy.splice(toIndex, 0, moved);
    const nextDeck: Presentation = {
      ...deck,
      updatedAt: Date.now(),
      slides: copy.map((s, idx) => ({ ...s, index: idx })),
    };

    set((state) => ({
      historyByDeck: pushSnapshotToHistory(state.historyByDeck, deck, "Перестановка слайдов"),
      presentations: state.presentations.map((p) =>
        p.id === presentationId ? nextDeck : p
      ),
    }));
    persistAsync(() => savePresentationToDb(nextDeck));
  },

  addElement: (presentationId, slideId, type) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck) return null;
    const theme = resolveTheme(deck.themeId, get().customThemes);
    let el: SlideElement;

    if (type === "chart") {
      el = {
        id: generateId("el"),
        type: "chart",
        chartKind: "bar",
        title: "Новая диаграмма",
        categories: ["A", "B", "C", "D"],
        series: [{ name: "Показатель", values: [25, 48, 36, 62] }],
        showLegend: true,
        showValues: true,
        x: 340,
        y: 180,
        width: 580,
        height: 360,
        zIndex: 5,
      };
    } else if (type === "table") {
      el = {
        id: generateId("el"),
        type: "table",
        headers: ["Параметр", "Значение", "Комментарий"],
        rows: [
          ["Охват", "84%", "Выше цели"],
          ["Срок", "14 дн.", "По графику"],
        ],
        x: 240,
        y: 220,
        width: 760,
        height: 260,
        zIndex: 5,
      };
    } else if (type === "diagram") {
      el = {
        id: generateId("el"),
        type: "diagram",
        variant: "process_steps",
        x: 140,
        y: 230,
        width: 1000,
        height: 260,
        zIndex: 5,
        nodes: [
          { id: generateId("n"), title: "Шаг 1", subtitle: "Сбор данных" },
          { id: generateId("n"), title: "Шаг 2", subtitle: "Обработка" },
          { id: generateId("n"), title: "Шаг 3", subtitle: "Результат" },
        ],
      };
    } else if (type === "image") {
      el = {
        id: generateId("el"),
        type: "image",
        src: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80",
        alt: "Иллюстрация слайда",
        objectFit: "cover",
        borderRadius: theme.geometry.cardRadius,
        x: 360,
        y: 160,
        width: 560,
        height: 360,
        zIndex: 5,
      };
    } else if (type === "shape") {
      el = {
        id: generateId("el"),
        type: "shape",
        shapeKind: "roundRect",
        fillColor: theme.palette.surface,
        strokeColor: theme.palette.border,
        strokeWidth: theme.geometry.cardBorderWidth,
        x: 180,
        y: 190,
        width: 440,
        height: 260,
        zIndex: 1,
      };
    } else {
      el = {
        id: generateId("el"),
        type: "text",
        role: "body",
        content: "Новый текстовый блок",
        x: 160,
        y: 260,
        width: 520,
        height: 120,
        zIndex: 5,
        style: {
          fontFamily: theme.typography.bodyFontVar,
          fontSize: 24,
          fontWeight: 400,
          fontStyle: "normal",
          textDecoration: "none",
          color: theme.palette.textPrimary,
          textAlign: "left",
          lineHeight: 1.4,
        },
      };
    }

    const nextDeck: Presentation = {
      ...deck,
      updatedAt: Date.now(),
      slides: deck.slides.map((s) =>
        s.id === slideId ? { ...s, elements: [...s.elements, el] } : s
      ),
    };

    set((state) => ({
      historyByDeck: pushSnapshotToHistory(state.historyByDeck, deck, "Добавление элемента"),
      presentations: state.presentations.map((p) =>
        p.id === presentationId ? nextDeck : p
      ),
    }));
    persistAsync(() => savePresentationToDb(nextDeck));
    return el;
  },

  duplicateElement: (presentationId, slideId, elementId) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck) return null;
    const slide = deck.slides.find((s) => s.id === slideId);
    const source = slide?.elements.find((el) => el.id === elementId);
    if (!slide || !source) return null;

    const maxZ = Math.max(1, ...slide.elements.map((e) => e.zIndex));
    const clone: SlideElement = {
      ...structuredClone(source),
      id: generateId("el"),
      x: Math.min(1280 - source.width, source.x + 24),
      y: Math.min(720 - source.height, source.y + 24),
      zIndex: maxZ + 1,
    };

    const nextDeck: Presentation = {
      ...deck,
      updatedAt: Date.now(),
      slides: deck.slides.map((s) =>
        s.id === slideId ? { ...s, elements: [...s.elements, clone] } : s
      ),
    };

    set((state) => ({
      historyByDeck: pushSnapshotToHistory(state.historyByDeck, deck, "Дублирование элемента"),
      presentations: state.presentations.map((p) =>
        p.id === presentationId ? nextDeck : p
      ),
    }));
    persistAsync(() => savePresentationToDb(nextDeck));
    return clone;
  },

  bringElementForward: (presentationId, slideId, elementId) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck) return;
    const slide = deck.slides.find((s) => s.id === slideId);
    const el = slide?.elements.find((e) => e.id === elementId);
    if (!slide || !el) return;

    const maxZ = Math.max(1, ...slide.elements.map((e) => e.zIndex));
    const nextDeck: Presentation = {
      ...deck,
      updatedAt: Date.now(),
      slides: deck.slides.map((s) =>
        s.id === slideId
          ? {
              ...s,
              elements: s.elements.map((item) =>
                item.id === elementId ? { ...item, zIndex: maxZ + 1 } : item
              ),
            }
          : s
      ),
    };

    set((state) => ({
      historyByDeck: pushSnapshotToHistory(state.historyByDeck, deck, "Слой на передний план"),
      presentations: state.presentations.map((p) =>
        p.id === presentationId ? nextDeck : p
      ),
    }));
    persistAsync(() => savePresentationToDb(nextDeck));
  },

  sendElementBackward: (presentationId, slideId, elementId) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck) return;
    const slide = deck.slides.find((s) => s.id === slideId);
    const el = slide?.elements.find((e) => e.id === elementId);
    if (!slide || !el) return;

    const minZ = Math.min(...slide.elements.map((e) => e.zIndex));
    const nextDeck: Presentation = {
      ...deck,
      updatedAt: Date.now(),
      slides: deck.slides.map((s) =>
        s.id === slideId
          ? {
              ...s,
              elements: s.elements.map((item) =>
                item.id === elementId
                  ? { ...item, zIndex: Math.max(0, minZ - 1) }
                  : { ...item, zIndex: item.zIndex + 1 }
              ),
            }
          : s
      ),
    };

    set((state) => ({
      historyByDeck: pushSnapshotToHistory(state.historyByDeck, deck, "Слой на задний план"),
      presentations: state.presentations.map((p) =>
        p.id === presentationId ? nextDeck : p
      ),
    }));
    persistAsync(() => savePresentationToDb(nextDeck));
  },

  deleteElement: (presentationId, slideId, elementId) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck) return;
    const nextDeck: Presentation = {
      ...deck,
      updatedAt: Date.now(),
      slides: deck.slides.map((s) =>
        s.id === slideId
          ? { ...s, elements: s.elements.filter((el) => el.id !== elementId) }
          : s
      ),
    };

    set((state) => ({
      historyByDeck: pushSnapshotToHistory(state.historyByDeck, deck, "Удаление элемента"),
      presentations: state.presentations.map((p) =>
        p.id === presentationId ? nextDeck : p
      ),
    }));
    persistAsync(() => savePresentationToDb(nextDeck));
  },

  splitTextOverflowToNextSlide: (
    presentationId,
    slideId,
    elementId,
    keptText,
    overflowText
  ) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck) return null;
    const slideIdx = deck.slides.findIndex((s) => s.id === slideId);
    if (slideIdx === -1) return null;
    const sourceSlide = deck.slides[slideIdx];
    const sourceEl = sourceSlide.elements.find((e) => e.id === elementId);
    if (!sourceEl || sourceEl.type !== "text") return null;

    const theme = resolveTheme(deck.themeId, get().customThemes);
    const titleEl = sourceSlide.elements.find(
      (e): e is TextElement => e.type === "text" && e.role === "title"
    );
    const nextTitle = titleEl
      ? `${titleEl.content.replace(/\s*\(продолжение\)$/i, "")} (продолжение)`
      : "Продолжение раздела";

    const newSlide: Slide = {
      id: generateId("slide"),
      index: slideIdx + 1,
      layoutId: "freeform",
      elements: [
        {
          id: generateId("el"),
          type: "text",
          role: "title",
          content: nextTitle,
          x: 80,
          y: 64,
          width: 1120,
          height: 76,
          zIndex: 2,
          style: {
            fontFamily: theme.typography.displayFontVar,
            fontSize: titleEl?.style.fontSize ?? 40,
            fontWeight: 700,
            fontStyle: "normal",
            textDecoration: "none",
            color: theme.palette.textPrimary,
            textAlign: "left",
            lineHeight: 1.15,
          },
        },
        {
          id: generateId("el"),
          type: "text",
          role: "body",
          content: overflowText,
          x: 80,
          y: 176,
          width: 1120,
          height: 460,
          zIndex: 2,
          style: {
            ...sourceEl.style,
          },
        },
      ],
    };

    const updatedSlides = deck.slides.map((s) =>
      s.id === slideId
        ? {
            ...s,
            elements: s.elements.map((el) =>
              el.id === elementId && el.type === "text" ? { ...el, content: keptText } : el
            ),
          }
        : s
    );
    updatedSlides.splice(slideIdx + 1, 0, newSlide);

    const nextDeck: Presentation = {
      ...deck,
      updatedAt: Date.now(),
      slides: updatedSlides.map((s, idx) => ({ ...s, index: idx })),
    };

    set((state) => ({
      historyByDeck: pushSnapshotToHistory(
        state.historyByDeck,
        deck,
        "Перенос переполнения на следующий слайд"
      ),
      presentations: state.presentations.map((p) =>
        p.id === presentationId ? nextDeck : p
      ),
    }));
    persistAsync(() => savePresentationToDb(nextDeck));
    return newSlide;
  },

  saveCustomTheme: (rawTheme) => {
    const normalized = normalizeTheme({
      ...rawTheme,
      isBuiltin: false,
      createdAt: rawTheme.createdAt ?? Date.now(),
    });
    const { theme } = auditAndFixThemeContrast(normalized);

    set((state) => {
      const exists = state.customThemes.some((t) => t.id === theme.id);
      return {
        customThemes: exists
          ? state.customThemes.map((t) => (t.id === theme.id ? theme : t))
          : [theme, ...state.customThemes],
      };
    });
    persistAsync(() => saveCustomThemeToDb(theme));
    return theme;
  },

  addCustomTheme: (prompt, name) => {
    const { theme } = generateThemeFromPrompt(prompt, { name });
    return get().saveCustomTheme(theme);
  },

  deleteCustomTheme: (themeId) => {
    const deletedTheme = get().customThemes.find((t) => t.id === themeId);
    const fallbackTheme = normalizeTheme(BUILTIN_THEMES[0]);
    const affectedDecks: Presentation[] = [];

    set((state) => ({
      customThemes: state.customThemes.filter((t) => t.id !== themeId),
      presentations: state.presentations.map((p) => {
        if (p.themeId !== themeId) return p;
        const { slides } = deletedTheme
          ? applyThemeToSlides(p.slides, deletedTheme, fallbackTheme)
          : { slides: p.slides };
        const updated: Presentation = {
          ...p,
          themeId: fallbackTheme.id,
          slides,
          updatedAt: Date.now(),
        };
        affectedDecks.push(updated);
        return updated;
      }),
    }));
    persistAsync(async () => {
      await deleteCustomThemeFromDb(themeId);
      for (const d of affectedDecks) {
        await savePresentationToDb(d);
      }
    });
  },

  saveManualVersion: (presentationId, label) => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck) return;
    const version: ProjectVersion = {
      id: generateId("ver"),
      presentationId,
      label: label.trim() || "Ручная контрольная точка",
      trigger: "manual",
      slidesCount: deck.slides.length,
      themeId: deck.themeId,
      slidesSnapshot: structuredClone(deck.slides),
      createdAt: Date.now(),
    };
    set((state) => ({ versions: [version, ...state.versions] }));
    persistAsync(() => saveVersionToDb(version));
  },

  deleteVersion: (versionId) => {
    set((state) => ({
      versions: state.versions.filter((v) => v.id !== versionId),
    }));
    persistAsync(() => deleteVersionFromDb(versionId));
  },

  restoreVersion: (versionId) => {
    const ver = get().versions.find((v) => v.id === versionId);
    if (!ver) return;
    const deck = get().presentations.find((p) => p.id === ver.presentationId);
    if (!deck) return;

    const nextDeck: Presentation = {
      ...deck,
      themeId: ver.themeId,
      slides: structuredClone(ver.slidesSnapshot),
      updatedAt: Date.now(),
    };
    const act = createActivityItem({
      presentationId: ver.presentationId,
      presentationTitle: deck.title,
      action: "restored_version",
      summary: `Восстановлена версия «${ver.label}»`,
    });

    set((state) => ({
      historyByDeck: pushSnapshotToHistory(
        state.historyByDeck,
        deck,
        `Откат к версии «${ver.label}»`
      ),
      presentations: state.presentations.map((p) =>
        p.id === ver.presentationId ? nextDeck : p
      ),
      activity: [act, ...state.activity],
    }));
    persistAsync(async () => {
      await savePresentationToDb(nextDeck);
      await addActivityToDb(act);
    });
  },

  replaceSlidesWithLog: (presentationId, nextSlides, summary, action = "ai_edit") => {
    const deck = get().presentations.find((p) => p.id === presentationId);
    if (!deck) return;

    const autoVer: ProjectVersion = {
      id: generateId("ver"),
      presentationId,
      label: `До: ${summary}`,
      trigger: "auto_ai",
      slidesCount: deck.slides.length,
      themeId: deck.themeId,
      slidesSnapshot: structuredClone(deck.slides),
      createdAt: Date.now(),
    };
    const nextDeck: Presentation = {
      ...deck,
      slides: structuredClone(nextSlides),
      updatedAt: Date.now(),
    };
    const act = createActivityItem({
      presentationId,
      presentationTitle: deck.title,
      action,
      summary,
    });

    set((state) => ({
      historyByDeck: pushSnapshotToHistory(state.historyByDeck, deck, summary),
      versions: [autoVer, ...state.versions],
      presentations: state.presentations.map((p) =>
        p.id === presentationId ? nextDeck : p
      ),
      activity: [act, ...state.activity],
    }));
    persistAsync(async () => {
      await saveVersionToDb(autoVer);
      await savePresentationToDb(nextDeck);
      await addActivityToDb(act);
    });
  },

  clearActivity: () => {
    set({ activity: [] });
    persistAsync(() => clearActivityFromDb());
  },
}));
