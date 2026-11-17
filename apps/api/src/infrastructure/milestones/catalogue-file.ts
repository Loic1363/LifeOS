import { readFileSync } from "node:fs";
import type { AchievementCatalogue } from "../../application/milestones/achievement-catalogue.js";
import {
  CATALOGUE_NAME,
  catalogueFaultMessage,
  parseCatalogue,
} from "../../domain/milestones/achievements/catalogue.js";

function readText(path: string): string {
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    throw new Error(`${CATALOGUE_NAME}: the file ${path} cannot be read`, {
      cause: error,
    });
  }
}

function readJson(path: string): unknown {
  const text = readText(path);
  try {
    return JSON.parse(text) as unknown;
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unreadable";
    throw new Error(
      `${CATALOGUE_NAME}: the file ${path} is not valid JSON (${reason})`,
      { cause: error },
    );
  }
}

export function loadCatalogueFile(path: string): AchievementCatalogue {
  const parsed = parseCatalogue(readJson(path));
  if (!parsed.ok) {
    throw new Error(parsed.issues.map(catalogueFaultMessage).join("\n"));
  }
  return parsed.value;
}
