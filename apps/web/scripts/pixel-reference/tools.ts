import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { ExploredBadgeCategory } from "../../src/ui/pixel/badges.ts";
import type { PictogramFamily } from "../../src/ui/pixel/pictograms.ts";
import {
  DRAFT_FAMILIES,
  REFERENCE_TIERS,
  type ReferenceCase,
} from "./cases.ts";
import type { PixelRows } from "./digest.ts";

interface ToolGrid {
  readonly w: number;
  readonly h: number;
  readonly px: readonly (string | null)[];
}

interface ToolPose {
  readonly stage: number;
  readonly dir: "B";
  readonly cond: object;
  readonly anim: string;
  readonly frame: number;
  readonly ground?: boolean;
}

interface CharacterTools {
  drawCharacter(pose: ToolPose): { readonly grid: ToolGrid };
  drawCell(pose: ToolPose): ToolGrid;
  drawProp(stage: number, dir: "B"): ToolGrid;
}

interface SceneTools {
  drawScene(stage: number): ToolGrid;
  drawSceneCell(pose: ToolPose): ToolGrid;
}

interface ToolCategory {
  readonly key: string;
  readonly shape: string;
  readonly picto: string;
  readonly area: string;
}

interface BadgeTools {
  readonly CATEGORIES: readonly ToolCategory[];
  drawBadge(badge: {
    readonly category: ToolCategory;
    readonly tier: number;
    readonly dir: "B";
    readonly locked: boolean;
  }): ToolGrid;
}

export interface ExplorationTools {
  readonly character: CharacterTools;
  readonly scenes: SceneTools;
  readonly badges: BadgeTools;
}

const TOOLS_FOLDER = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../../../docs/design/explorations/04-character-pixel/tools",
);

const DRAFT_PICTOGRAMS: Readonly<Partial<Record<PictogramFamily, string>>> = {
  "running-distance": "shoe",
  nights: "moon",
  "kilograms-lost": "arrow",
  "gym-sessions": "dumbbell",
  "alcohol-free-days": "glass",
  "days-logged": "check",
};

const toolFile = (name: string): string =>
  pathToFileURL(resolve(TOOLS_FOLDER, name)).href;

export async function loadExplorationTools(): Promise<ExplorationTools> {
  const [character, scenes, badges] = await Promise.all([
    import(toolFile("character.mjs")) as Promise<CharacterTools>,
    import(toolFile("scenes.mjs")) as Promise<SceneTools>,
    import(toolFile("badges.mjs")) as Promise<BadgeTools>,
  ]);
  return { character, scenes, badges };
}

function rowsOf(grid: ToolGrid): PixelRows {
  return Array.from({ length: grid.h }, (_, y) =>
    grid.px.slice(y * grid.w, (y + 1) * grid.w),
  );
}

function toolCategory(
  tools: ExplorationTools,
  category: ExploredBadgeCategory,
): ToolCategory {
  const drafted = tools.badges.CATEGORIES.find(({ key }) => key === category);
  if (drafted === undefined) {
    throw new Error(`The exploration has no badge category "${category}"`);
  }
  return {
    ...drafted,
    picto: DRAFT_PICTOGRAMS[DRAFT_FAMILIES[category]] ?? drafted.picto,
  };
}

export function toolRows(
  tools: ExplorationTools,
  reference: ReferenceCase,
): PixelRows {
  if (reference.kind === "prop") {
    return rowsOf(tools.character.drawProp(reference.stage - 1, "B"));
  }
  if (reference.kind === "scene") {
    return rowsOf(tools.scenes.drawScene(reference.stage - 1));
  }
  if (reference.kind === "badge") {
    return rowsOf(
      tools.badges.drawBadge({
        category: toolCategory(tools, reference.category),
        tier: REFERENCE_TIERS.indexOf(reference.tier),
        dir: "B",
        locked: reference.locked,
      }),
    );
  }
  const pose: ToolPose = {
    stage: reference.stage - 1,
    dir: "B",
    cond: reference.traits,
    anim: reference.animation,
    frame: reference.frame,
  };
  switch (reference.kind) {
    case "character":
      return rowsOf(tools.character.drawCharacter(pose).grid);
    case "cell":
      return rowsOf(tools.character.drawCell(pose));
    case "bare-cell":
      return rowsOf(tools.character.drawCell({ ...pose, ground: false }));
    case "scene-cell":
      return rowsOf(tools.scenes.drawSceneCell(pose));
  }
}
