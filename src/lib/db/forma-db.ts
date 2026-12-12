import Dexie, { type EntityTable } from "dexie";
import {
  ActivityLogItem,
  Presentation,
  ProjectVersion,
  ThemeDefinition,
} from "@/types/presentation";
import { normalizeTheme } from "@/lib/themes/builtin-themes";
import {
  MOCK_ACTIVITY,
  MOCK_PRESENTATIONS,
  MOCK_VERSIONS,
} from "@/lib/mock/mock-presentations";

const SEED_FLAG_KEY = "forma-db-seeded-v1";

export class FormaDB extends Dexie {
  presentations!: EntityTable<Presentation, "id">;
  customThemes!: EntityTable<ThemeDefinition, "id">;
  projectVersions!: EntityTable<ProjectVersion, "id">;
  activityHistory!: EntityTable<ActivityLogItem, "id">;

  constructor() {
    super("FormaSlidesDB");
    this.version(1).stores({
      presentations: "id, updatedAt, createdAt, themeId",
      customThemes: "id, createdAt",
      projectVersions: "id, presentationId, createdAt",
      activityHistory: "id, presentationId, action, createdAt",
    });
  }
}

let dbInstance: FormaDB | null = null;

export function getFormaDb(): FormaDB | null {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return null;
  }
  if (!dbInstance) {
    dbInstance = new FormaDB();
  }
  return dbInstance;
}

async function seedDatabaseIfFirstRun(db: FormaDB): Promise<void> {
  try {
    const alreadySeeded = window.localStorage.getItem(SEED_FLAG_KEY) === "1";
    if (alreadySeeded) return;

    const existingCount = await db.presentations.count();
    if (existingCount === 0) {
      await db.transaction(
        "rw",
        [db.presentations, db.projectVersions, db.activityHistory],
        async () => {
          await db.presentations.bulkPut(MOCK_PRESENTATIONS);
          await db.projectVersions.bulkPut(MOCK_VERSIONS);
          await db.activityHistory.bulkPut(MOCK_ACTIVITY);
        }
      );
    }
    window.localStorage.setItem(SEED_FLAG_KEY, "1");
  } catch (err) {
    console.warn("FormaDB seed skipped:", err);
  }
}

export async function loadAllWorkspaceData(): Promise<{
  presentations: Presentation[];
  customThemes: ThemeDefinition[];
  versions: ProjectVersion[];
  activity: ActivityLogItem[];
}> {
  const db = getFormaDb();
  if (!db) {
    return {
      presentations: MOCK_PRESENTATIONS,
      customThemes: [],
      versions: MOCK_VERSIONS,
      activity: MOCK_ACTIVITY,
    };
  }

  await seedDatabaseIfFirstRun(db);

  const [presentations, rawCustomThemes, versions, activity] = await Promise.all([
    db.presentations.orderBy("updatedAt").reverse().toArray(),
    db.customThemes.toArray(),
    db.projectVersions.orderBy("createdAt").reverse().toArray(),
    db.activityHistory.orderBy("createdAt").reverse().toArray(),
  ]);

  const customThemes = rawCustomThemes
    .map(normalizeTheme)
    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));

  return { presentations, customThemes, versions, activity };
}

export async function savePresentationToDb(deck: Presentation): Promise<void> {
  const db = getFormaDb();
  if (!db) return;
  await db.presentations.put(structuredClone(deck));
}

export async function deletePresentationFromDb(id: string): Promise<void> {
  const db = getFormaDb();
  if (!db) return;
  await db.transaction("rw", [db.presentations, db.projectVersions], async () => {
    await db.presentations.delete(id);
    await db.projectVersions.where("presentationId").equals(id).delete();
  });
}

export async function saveCustomThemeToDb(theme: ThemeDefinition): Promise<void> {
  const db = getFormaDb();
  if (!db) return;
  await db.customThemes.put(
    structuredClone({
      ...theme,
      createdAt: theme.createdAt ?? Date.now(),
    })
  );
}

export async function deleteCustomThemeFromDb(id: string): Promise<void> {
  const db = getFormaDb();
  if (!db) return;
  await db.customThemes.delete(id);
}

export async function saveVersionToDb(ver: ProjectVersion): Promise<void> {
  const db = getFormaDb();
  if (!db) return;
  await db.projectVersions.put(structuredClone(ver));
}

export async function deleteVersionFromDb(id: string): Promise<void> {
  const db = getFormaDb();
  if (!db) return;
  await db.projectVersions.delete(id);
}

export async function addActivityToDb(item: ActivityLogItem): Promise<void> {
  const db = getFormaDb();
  if (!db) return;
  await db.activityHistory.put(structuredClone(item));
}

export async function clearActivityFromDb(): Promise<void> {
  const db = getFormaDb();
  if (!db) return;
  await db.activityHistory.clear();
}
