import type { AchievementCatalogue } from "../../application/milestones/achievement-catalogue.js";
import {
  CATALOGUE_NAME,
  catalogueFaultMessage,
  parseCatalogue,
} from "../../domain/milestones/achievements/catalogue.js";
import { readJsonFile } from "./json-file.js";

export function loadCatalogueFile(path: string): AchievementCatalogue {
  const parsed = parseCatalogue(readJsonFile(path, CATALOGUE_NAME));
  if (!parsed.ok) {
    throw new Error(parsed.issues.map(catalogueFaultMessage).join("\n"));
  }
  return parsed.value;
}
