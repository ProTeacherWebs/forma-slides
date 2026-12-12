import { ModelPreference } from "@/types/presentation";

export type ProjectSortOption = "updatedDesc" | "createdDesc" | "titleAsc";

export interface UiPrefs {
  modelPreference: ModelPreference;
  projectSort: ProjectSortOption;
}

const PREFS_KEY = "forma-ui-prefs-v1";

const DEFAULT_PREFS: UiPrefs = {
  modelPreference: "auto",
  projectSort: "updatedDesc",
};

export function readUiPrefs(): UiPrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<UiPrefs>;
    const modelPreference: ModelPreference =
      parsed.modelPreference === "gemini" ||
      parsed.modelPreference === "groq" ||
      parsed.modelPreference === "auto"
        ? parsed.modelPreference
        : "auto";
    const projectSort: ProjectSortOption =
      parsed.projectSort === "createdDesc" ||
      parsed.projectSort === "titleAsc" ||
      parsed.projectSort === "updatedDesc"
        ? parsed.projectSort
        : "updatedDesc";
    return { modelPreference, projectSort };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function writeUiPrefs(patch: Partial<UiPrefs>): UiPrefs {
  const next = { ...readUiPrefs(), ...patch };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota/storage errors
    }
  }
  return next;
}
