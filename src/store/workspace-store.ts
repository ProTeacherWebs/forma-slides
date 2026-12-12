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
import {
  buildGeneratedMockDeck,
  MOCK_ACTIVITY,
  MOCK_PRESENTATIONS,
  MOCK_VERSIONS,
} from "@/lib/mock/mock-presentations";
import { BUILTIN_THEMES, resolveTheme } from "@/lib/themes/builtin-themes";
import { reflowSlideToLayout } from "@/lib/layout/layout-catalog";
import { generateId } from "@/lib/utils";

interface WorkspaceState {
  presentations: Presentation[];
  customThemes: ThemeDefinition[];
  versions: ProjectVersion[];
  activity: ActivityLogItem[];
  modelPreference: ModelPreference;

  setModelPreference: (pref: ModelPreference) => void;
  createBlankPresentation: (themeId?: string) => Presentation;
  createMockPresentation: (params: {
    title: string;
    slideCount: number;
    themeId: string;
    sourceLabel?: string;
  }) => Presentation;
  renamePresentation: (id: string, title: string) => void;
  duplicatePresentation: (id: string) => Presentation | null;
  deletePresentation: (id: string) => void;

  setPresentationTheme: (presentationId: string, themeId: string) => void;
  applySlideLayout: (presentationId: string, slideId: string, layoutId: SlideLayoutId) => void;
  updateElementStyle: (
    presentationId: string,
    slideId: string,
    elementId: string,
    patch: Partial<TextElement["style"]>
  ) => void;
  updateTextContent: (
    presentationId: string,
    slideId: string,
    elementId: string,
    content: string
  ) => void;
  addSlide: (presentationId: string, afterIndex?: number) => Slide | null;
  duplicateSlide: (presentationId: string, slideId: string) => Slide | null;
  deleteSlide: (presentationId: string, slideId: string) => void;
  moveSlide: (presentationId: string, fromIndex: number, toIndex: number) => void;
  addElement: (presentationId: string, slideId: string, type: ElementType) => SlideElement | null;
  deleteElement: (presentationId: string, slideId: string, elementId: string) => void;

  addCustomTheme: (prompt: string, name?: string) => ThemeDefinition;
  deleteCustomTheme: (themeId: string) => void;

  saveManualVersion: (presentationId: string, label: string) => void;
  restoreVersion: (versionId: string) => void;
  replaceSlidesWithLog: (
    presentationId: string,
    nextSlides: Slide[],
    summary: string,
    action?: ActivityAction
  ) => void;
}

function logActivity(
  state: WorkspaceState,
  item: Omit<ActivityLogItem, "id" | "createdAt">
): ActivityLogItem[] {
  return [
    {
      ...item,
      id: generateId("act"),
      createdAt: Date.now(),
    },
    ...state.activity,
  ];
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  presentations: MOCK_PRESENTATIONS,
  customThemes: [],
  versions: MOCK_VERSIONS,
  activity: MOCK_ACTIVITY,
  modelPreference: "auto",

  setModelPreference: (modelPreference) => set({ modelPreference }),

  createBlankPresentation: (themeId = "swiss-editorial") => {
    const theme = resolveTheme(themeId, get().customThemes);
    const deck = buildGeneratedMockDeck({
      title: "Новая презентация",
      slideCount: 3,
      theme,
    });
    set((state) => ({
      presentations: [deck, ...state.presentations],
      activity: logActivity(state, {
        presentationId: deck.id,
        presentationTitle: deck.title,
        action: "created",
        summary: `Создан пустой проект в стиле ${theme.name}`,
      }),
    }));
    return deck;
  },

  createMockPresentation: ({ title, slideCount, themeId, sourceLabel }) => {
    const theme = resolveTheme(themeId, get().customThemes);
    const deck = buildGeneratedMockDeck({ title, slideCount, theme });
    set((state) => ({
      presentations: [deck, ...state.presentations],
      activity: logActivity(state, {
        presentationId: deck.id,
        presentationTitle: deck.title,
        action: sourceLabel ? "imported" : "created",
        summary: sourceLabel
          ? `Подготовлен прототип из источника «${sourceLabel}» (${slideCount} слайдов)`
          : `Создан прототип презентации (${slideCount} слайдов, стиль ${theme.name})`,
      }),
    }));
    return deck;
  },

  renamePresentation: (id, title) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    set((state) => ({
      presentations: state.presentations.map((p) =>
        p.id === id ? { ...p, title: trimmed, updatedAt: Date.now() } : p
      ),
      activity: logActivity(state, {
        presentationId: id,
        presentationTitle: trimmed,
        action: "renamed",
        summary: `Презентация переименована в «${trimmed}»`,
      }),
    }));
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
    set((state) => ({
      presentations: [copy, ...state.presentations],
      activity: logActivity(state, {
        presentationId: copy.id,
        presentationTitle: copy.title,
        action: "created",
        summary: `Создана копия проекта «${source.title}»`,
      }),
    }));
    return copy;
  },

  deletePresentation: (id) => {
    set((state) => ({
      presentations: state.presentations.filter((p) => p.id !== id),
      versions: state.versions.filter((v) => v.presentationId !== id),
    }));
  },

  setPresentationTheme: (presentationId, themeId) => {
    const theme = resolveTheme(themeId, get().customThemes);
    set((state) => ({
      presentations: state.presentations.map((deck) => {
        if (deck.id !== presentationId) return deck;
        const slides = deck.slides.map((slide) => ({
          ...slide,
          elements: slide.elements.map((el) => {
            if (el.type !== "text") return el;
            const isDisplay = el.role === "title" || el.role === "stat" || el.role === "quote";
            const nextColor =
              el.role === "stat"
                ? theme.palette.accent
                : el.role === "subtitle"
                  ? theme.palette.textSecondary
                  : theme.palette.textPrimary;
            return {
              ...el,
              style: {
                ...el.style,
                fontFamily: isDisplay
                  ? theme.typography.displayFontVar
                  : theme.typography.bodyFontVar,
                color: nextColor,
              },
            };
          }),
        }));
        return { ...deck, themeId: theme.id, slides, updatedAt: Date.now() };
      }),
    }));
  },

  applySlideLayout: (presentationId, slideId, layoutId) => {
    const customThemes = get().customThemes;
    set((state) => ({
      presentations: state.presentations.map((deck) => {
        if (deck.id !== presentationId) return deck;
        const theme = resolveTheme(deck.themeId, customThemes);
        return {
          ...deck,
          updatedAt: Date.now(),
          slides: deck.slides.map((s) =>
            s.id === slideId ? reflowSlideToLayout(s, layoutId, theme) : s
          ),
        };
      }),
    }));
  },

  updateElementStyle: (presentationId, slideId, elementId, patch) => {
    set((state) => ({
      presentations: state.presentations.map((deck) => {
        if (deck.id !== presentationId) return deck;
        return {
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
      }),
    }));
  },

  updateTextContent: (presentationId, slideId, elementId, content) => {
    set((state) => ({
      presentations: state.presentations.map((deck) => {
        if (deck.id !== presentationId) return deck;
        return {
          ...deck,
          updatedAt: Date.now(),
          slides: deck.slides.map((slide) => {
            if (slide.id !== slideId) return slide;
            return {
              ...slide,
              elements: slide.elements.map((el) =>
                el.id === elementId && el.type === "text" ? { ...el, content } : el
              ),
            };
          }),
        };
      }),
    }));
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

    set((state) => ({
      presentations: state.presentations.map((p) => {
        if (p.id !== presentationId) return p;
        const copy = [...p.slides];
        copy.splice(insertAt, 0, newSlide);
        return {
          ...p,
          updatedAt: Date.now(),
          slides: copy.map((s, idx) => ({ ...s, index: idx })),
        };
      }),
    }));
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
    set((state) => ({
      presentations: state.presentations.map((p) => {
        if (p.id !== presentationId) return p;
        const copy = [...p.slides];
        copy.splice(idx + 1, 0, clone);
        return {
          ...p,
          updatedAt: Date.now(),
          slides: copy.map((s, i) => ({ ...s, index: i })),
        };
      }),
    }));
    return clone;
  },

  deleteSlide: (presentationId, slideId) => {
    set((state) => ({
      presentations: state.presentations.map((p) => {
        if (p.id !== presentationId || p.slides.length <= 1) return p;
        const filtered = p.slides.filter((s) => s.id !== slideId);
        return {
          ...p,
          updatedAt: Date.now(),
          slides: filtered.map((s, idx) => ({ ...s, index: idx })),
        };
      }),
    }));
  },

  moveSlide: (presentationId, fromIndex, toIndex) => {
    set((state) => ({
      presentations: state.presentations.map((p) => {
        if (p.id !== presentationId) return p;
        if (
          fromIndex < 0 ||
          toIndex < 0 ||
          fromIndex >= p.slides.length ||
          toIndex >= p.slides.length
        ) {
          return p;
        }
        const copy = [...p.slides];
        const [moved] = copy.splice(fromIndex, 1);
        copy.splice(toIndex, 0, moved);
        return {
          ...p,
          updatedAt: Date.now(),
          slides: copy.map((s, idx) => ({ ...s, index: idx })),
        };
      }),
    }));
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

    set((state) => ({
      presentations: state.presentations.map((p) => {
        if (p.id !== presentationId) return p;
        return {
          ...p,
          updatedAt: Date.now(),
          slides: p.slides.map((s) =>
            s.id === slideId ? { ...s, elements: [...s.elements, el] } : s
          ),
        };
      }),
    }));
    return el;
  },

  deleteElement: (presentationId, slideId, elementId) => {
    set((state) => ({
      presentations: state.presentations.map((p) => {
        if (p.id !== presentationId) return p;
        return {
          ...p,
          updatedAt: Date.now(),
          slides: p.slides.map((s) =>
            s.id === slideId
              ? { ...s, elements: s.elements.filter((el) => el.id !== elementId) }
              : s
          ),
        };
      }),
    }));
  },

  addCustomTheme: (prompt, name) => {
    const cleanPrompt = prompt.trim();
    const isDark = /тёмн|темн|ноч|dark|графит|угол/i.test(cleanPrompt);
    const isWarm = /терракот|тёпл|тепл|песч|warm|оранж/i.test(cleanPrompt);
    const isGreen = /зелен|лес|шалфей|эко|botan|green/i.test(cleanPrompt);

    const base = BUILTIN_THEMES[0];
    const theme: ThemeDefinition = {
      id: generateId("theme"),
      name: name?.trim() || (cleanPrompt.slice(0, 28) || "Пользовательский стиль"),
      description: cleanPrompt || "Созданный стиль оформления",
      isBuiltin: false,
      prompt: cleanPrompt,
      palette: isDark
        ? {
            background: "#13161B",
            surface: "#1D222A",
            textPrimary: "#F3F4F6",
            textSecondary: "#9CA3AF",
            accent: isWarm ? "#F59E0B" : "#60A5FA",
            accentContrast: "#0F172A",
            border: "#2E3540",
            chartColors: ["#60A5FA", "#34D399", "#F59E0B", "#A78BFA", "#94A3B8"],
          }
        : {
            background: isWarm ? "#FAF6F0" : isGreen ? "#F2F6F3" : "#F8FAFC",
            surface: "#FFFFFF",
            textPrimary: "#18181B",
            textSecondary: "#52525B",
            accent: isWarm ? "#C2410C" : isGreen ? "#15803D" : "#1D4ED8",
            accentContrast: "#FFFFFF",
            border: isWarm ? "#E7DFD3" : "#E2E8F0",
            chartColors: isWarm
              ? ["#C2410C", "#18181B", "#D97706", "#78716C", "#A8A29E"]
              : ["#15803D", "#0F766E", "#18181B", "#64748B", "#94A3B8"],
          },
      typography: base.typography,
      geometry: {
        cardRadius: isWarm ? 8 : 6,
        cardBorderWidth: 1,
        accentBarPosition: "top",
        gridStyle: "clean",
      },
    };

    set((state) => ({ customThemes: [theme, ...state.customThemes] }));
    return theme;
  },

  deleteCustomTheme: (themeId) => {
    set((state) => ({
      customThemes: state.customThemes.filter((t) => t.id !== themeId),
      presentations: state.presentations.map((p) =>
        p.themeId === themeId ? { ...p, themeId: BUILTIN_THEMES[0].id } : p
      ),
    }));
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
  },

  restoreVersion: (versionId) => {
    const ver = get().versions.find((v) => v.id === versionId);
    if (!ver) return;
    set((state) => ({
      presentations: state.presentations.map((p) =>
        p.id === ver.presentationId
          ? {
              ...p,
              themeId: ver.themeId,
              slides: structuredClone(ver.slidesSnapshot),
              updatedAt: Date.now(),
            }
          : p
      ),
      activity: logActivity(state, {
        presentationId: ver.presentationId,
        presentationTitle:
          state.presentations.find((p) => p.id === ver.presentationId)?.title || "Презентация",
        action: "restored_version",
        summary: `Восстановлена версия «${ver.label}»`,
      }),
    }));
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
    set((state) => ({
      versions: [autoVer, ...state.versions],
      presentations: state.presentations.map((p) =>
        p.id === presentationId
          ? { ...p, slides: structuredClone(nextSlides), updatedAt: Date.now() }
          : p
      ),
      activity: logActivity(state, {
        presentationId,
        presentationTitle: deck.title,
        action,
        summary,
      }),
    }));
  },
}));
