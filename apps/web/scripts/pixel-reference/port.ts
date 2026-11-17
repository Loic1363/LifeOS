import { drawBadge } from "../../src/ui/pixel/badges.ts";
import {
  drawCharacter,
  drawCharacterCell,
  drawProp,
} from "../../src/ui/pixel/character.ts";
import { drawScene, drawSceneCell } from "../../src/ui/pixel/scenes.ts";
import { DRAFT_FAMILIES, type ReferenceCase } from "./cases.ts";
import type { PixelRows } from "./digest.ts";

export function portRows(reference: ReferenceCase): PixelRows {
  switch (reference.kind) {
    case "character":
      return drawCharacter(reference).grid.rows();
    case "cell":
      return drawCharacterCell(reference).rows();
    case "bare-cell":
      return drawCharacterCell({ ...reference, ground: false }).rows();
    case "scene-cell":
      return drawSceneCell(reference).rows();
    case "prop":
      return drawProp(reference.stage).rows();
    case "scene":
      return drawScene(reference.stage).rows();
    case "badge":
      return drawBadge({
        category: reference.category,
        tier: reference.tier,
        locked: reference.locked,
        family: DRAFT_FAMILIES[reference.category],
      }).rows();
  }
}
