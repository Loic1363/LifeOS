import { summarizeDemoData } from "../../src/application/demo/demo-data-summary.ts";
import { defaultEntryDate } from "../../src/domain/calendar/entry-date.ts";
import { openDemoDataDatabase } from "../../src/interface/demo/demo-data-database.ts";
import { applyMigrations } from "../apply-migrations.ts";
import { formatDemoSummary } from "../demo-seed.ts";
import { generatePreviewData } from "./demo/preview-demo-data.ts";
import {
  PREVIEW_DATABASE,
  requirePreviewDatabaseUrl,
} from "./preview-database.ts";

export type LoadOutcome = "loaded" | "kept";

export async function migratePreviewDatabase(
  previewUrl: string,
): Promise<void> {
  await applyMigrations(requirePreviewDatabaseUrl(previewUrl));
}

export async function loadPreviewData(
  previewUrl: string,
  onlyWhenEmpty: boolean,
): Promise<LoadOutcome> {
  const database = openDemoDataDatabase(requirePreviewDatabaseUrl(previewUrl));
  try {
    if (onlyWhenEmpty && (await database.seeding.holdsData())) {
      return "kept";
    }
    const data = generatePreviewData(defaultEntryDate(database.clock.now()));
    await database.seeding.replaceEverythingWith(data);
    console.log(formatDemoSummary(PREVIEW_DATABASE, summarizeDemoData(data)));
    return "loaded";
  } finally {
    await database.close();
  }
}
