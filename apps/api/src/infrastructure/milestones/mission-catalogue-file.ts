import type { MissionCatalogue } from "../../application/milestones/mission-catalogue.js";
import {
  MISSION_CATALOGUE_NAME,
  missionCatalogueFaultMessage,
  parseMissionCatalogue,
} from "../../domain/milestones/missions/mission-catalogue.js";
import { readJsonFile } from "./json-file.js";

export function loadMissionCatalogueFile(path: string): MissionCatalogue {
  const parsed = parseMissionCatalogue(
    readJsonFile(path, MISSION_CATALOGUE_NAME),
  );
  if (!parsed.ok) {
    throw new Error(parsed.issues.map(missionCatalogueFaultMessage).join("\n"));
  }
  return parsed.value;
}
