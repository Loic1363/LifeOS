import { summarizeDemoData } from "../../src/application/demo/demo-data-summary.ts";
import { defaultEntryDate } from "../../src/domain/calendar/entry-date.ts";
import {
  type DemoDataDatabase,
  openDemoDataDatabase,
} from "../../src/interface/demo/demo-data-database.ts";
import { applyMigrations } from "../apply-migrations.ts";
import { formatDemoSummary } from "../demo-seed.ts";
import { generatePreviewData } from "./demo/preview-demo-data.ts";
import {
  PREVIEW_DATABASE,
  requirePreviewDatabaseUrl,
} from "./preview-database.ts";

export type LoadOutcome = "loaded" | "refreshed" | "kept";

export type LoadMode = "fresh" | "when-empty-or-old";

export interface PreviewDataState {
  readonly holdsData: boolean;
  readonly reachesToday: boolean;
}

export function outcomeFor(
  mode: LoadMode,
  { holdsData, reachesToday }: PreviewDataState,
): LoadOutcome {
  if (mode === "fresh" || !holdsData) {
    return "loaded";
  }
  return reachesToday ? "kept" : "refreshed";
}

export async function migratePreviewDatabase(
  previewUrl: string,
): Promise<void> {
  await applyMigrations(requirePreviewDatabaseUrl(previewUrl));
}

export async function loadPreviewDataInto(
  database: DemoDataDatabase,
  mode: LoadMode,
): Promise<LoadOutcome> {
  const today = defaultEntryDate(database.clock.now());
  const { seeding, settings } = database;
  const holdsData = await seeding.holdsData();
  const outcome = outcomeFor(mode, {
    holdsData,
    reachesToday: holdsData && (await seeding.garminReaches(today)),
  });
  if (outcome === "kept") {
    return outcome;
  }
  const chosen = outcome === "refreshed" ? await settings.load() : null;
  const data = generatePreviewData(today);
  await seeding.replaceEverythingWith(data);
  if (chosen !== null) {
    await settings.save(chosen);
  }
  console.log(formatDemoSummary(PREVIEW_DATABASE, summarizeDemoData(data)));
  return outcome;
}

export async function loadPreviewData(
  previewUrl: string,
  mode: LoadMode,
): Promise<LoadOutcome> {
  const database = openDemoDataDatabase(requirePreviewDatabaseUrl(previewUrl));
  try {
    return await loadPreviewDataInto(database, mode);
  } finally {
    await database.close();
  }
}
