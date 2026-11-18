import type { BadgeCategory, BadgeTier } from "./badges";
import type {
  CharacterAnimation,
  CharacterTraits,
  StageNumber,
  TraitLevel,
} from "./character";
import { IDLE_FRAMES, WALK_FRAMES } from "./character";

export type PixelArtwork = ReadonlyMap<string, string>;

export const NO_ARTWORK: PixelArtwork = new Map<string, string>();

export const ARTWORK_EXTENSIONS = ["png", "svg"] as const;

export const ARTWORK_FOLDERS = {
  scenes: "scenes",
  character: "character",
  badgeFrames: "badges/frames",
  badgePictograms: "badges/pictograms",
  chest: "chest",
} as const;

export const LOCKED_SUFFIX = "-locked";

export const LAYERED_TRAITS = [
  "weight",
  "gym",
  "social",
  "sleep",
  "learning",
] as const;

export type LayeredTrait = (typeof LAYERED_TRAITS)[number];

export const TRAIT_LAYER_STATES: Readonly<
  Record<LayeredTrait, readonly (string | null)[]>
> = {
  weight: ["heavier", "middle", "lean"],
  gym: ["soft", "middle", "defined"],
  social: ["hunched", "neutral", "upright"],
  sleep: ["heavy", "light", "rested"],
  learning: [null, "glasses"],
};

export const SHEET_IDLE_CELLS = IDLE_FRAMES;
export const SHEET_FULL_CELLS = IDLE_FRAMES + 3 * WALK_FRAMES;

export function artworkUrl(artwork: PixelArtwork, name: string): string | null {
  for (const extension of ARTWORK_EXTENSIONS) {
    const url = artwork.get(`${name}.${extension}`);
    if (url !== undefined) {
      return url;
    }
  }
  return null;
}

export const CHEST_ARTWORK_NAME = `${ARTWORK_FOLDERS.chest}/chest`;
export const COIN_ARTWORK_NAME = `${ARTWORK_FOLDERS.chest}/coin`;

export function sceneArtworkName(stage: StageNumber): string {
  return `${ARTWORK_FOLDERS.scenes}/stage-${String(stage)}`;
}

export function stageArtworkName(stage: StageNumber): string {
  return `${ARTWORK_FOLDERS.character}/stage-${String(stage)}`;
}

export function traitLayerArtworkName(
  stage: StageNumber,
  trait: LayeredTrait,
  level: number,
): string | null {
  const state = TRAIT_LAYER_STATES[trait][level] ?? null;
  return state === null ? null : `${stageArtworkName(stage)}-${trait}-${state}`;
}

export function badgeFrameArtworkName(
  category: BadgeCategory,
  tier: BadgeTier,
): string {
  return `${ARTWORK_FOLDERS.badgeFrames}/${category}-${tier}`;
}

export function pictogramArtworkName(family: string): string {
  return `${ARTWORK_FOLDERS.badgePictograms}/${family}`;
}

export interface TraitLayerArtwork {
  readonly trait: LayeredTrait;
  readonly url: string;
}

export interface CharacterArtwork {
  readonly scene: string | null;
  readonly stage: string | null;
  readonly layers: readonly TraitLayerArtwork[];
}

export function characterArtwork(
  artwork: PixelArtwork,
  stage: StageNumber,
  traits: CharacterTraits,
): CharacterArtwork {
  return {
    scene: artworkUrl(artwork, sceneArtworkName(stage)),
    stage: artworkUrl(artwork, stageArtworkName(stage)),
    layers: LAYERED_TRAITS.flatMap((trait) => {
      const name = traitLayerArtworkName(stage, trait, traits[trait]);
      const url = name === null ? null : artworkUrl(artwork, name);
      return url === null ? [] : [{ trait, url }];
    }),
  };
}

export interface BadgePartArtwork {
  readonly url: string;
  readonly faded: boolean;
}

export interface BadgeArtwork {
  readonly frame: BadgePartArtwork | null;
  readonly pictogram: BadgePartArtwork | null;
}

function badgePart(
  artwork: PixelArtwork,
  name: string,
  locked: boolean,
): BadgePartArtwork | null {
  if (locked) {
    const drawnLocked = artworkUrl(artwork, `${name}${LOCKED_SUFFIX}`);
    if (drawnLocked !== null) {
      return { url: drawnLocked, faded: false };
    }
  }
  const url = artworkUrl(artwork, name);
  return url === null ? null : { url, faded: locked };
}

export interface BadgeIdentity {
  readonly category: BadgeCategory;
  readonly tier: BadgeTier;
  readonly family: string;
  readonly locked: boolean;
}

export function badgeArtwork(
  artwork: PixelArtwork,
  badge: BadgeIdentity,
): BadgeArtwork {
  return {
    frame: badgePart(
      artwork,
      badgeFrameArtworkName(badge.category, badge.tier),
      badge.locked,
    ),
    pictogram: badgePart(
      artwork,
      pictogramArtworkName(badge.family),
      badge.locked,
    ),
  };
}

export interface ImageSize {
  readonly width: number;
  readonly height: number;
}

export function sheetCells(
  image: ImageSize,
  cellWidth: number,
  cellHeight: number,
): number {
  if (image.width <= 0 || image.height <= 0) {
    return 1;
  }
  return Math.max(
    1,
    Math.round(image.width / image.height / (cellWidth / cellHeight)),
  );
}

export interface SheetFrame {
  readonly animation: CharacterAnimation;
  readonly frame: number;
  readonly speed: TraitLevel;
}

export function sheetFrameShown(cells: number, wanted: SheetFrame): SheetFrame {
  if (cells >= SHEET_FULL_CELLS) {
    return wanted;
  }
  return cells >= SHEET_IDLE_CELLS
    ? { ...wanted, animation: "idle" }
    : { ...wanted, animation: "idle", frame: 0 };
}

export function sheetCellIndex(cells: number, wanted: SheetFrame): number {
  const shown = sheetFrameShown(cells, wanted);
  return shown.animation === "idle"
    ? shown.frame % IDLE_FRAMES
    : IDLE_FRAMES + shown.speed * WALK_FRAMES + (shown.frame % WALK_FRAMES);
}
