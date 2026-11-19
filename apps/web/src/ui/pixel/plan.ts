import {
  type BadgeArtwork,
  type BadgeIdentity,
  type BadgePartArtwork,
  type CharacterArtwork,
  type ImageSize,
  type LayeredTrait,
  type SheetFrame,
  sheetCellIndex,
  sheetCells,
  sheetFrameShown,
} from "./artwork";
import { BADGE_CELL, drawBadgeFrame, drawPictogram } from "./badges";
import {
  CHEST_CELL,
  CHEST_FRAMES,
  COIN_CELL,
  chestFrame,
  drawChest,
  drawCoin,
} from "./chest";
import {
  CHARACTER_CELL,
  type CharacterAnimation,
  type CharacterTraits,
  RESTING_TRAITS,
  type StageNumber,
  drawCharacter,
  drawCharacterCell,
  drawGround,
  drawProp,
} from "./character";
import type { PixelColor, PixelGrid, PixelLayer } from "./grid";
import { pictogramOf } from "./pictograms";
import {
  SCENE_CHARACTER_OFFSET,
  SCENE_HEIGHT,
  SCENE_WIDTH,
  drawScene,
} from "./scenes";

export type PaletteName = "scene" | "figure";

export interface GridLayer {
  readonly kind: "grid";
  readonly grid: PixelGrid;
  readonly x: number;
  readonly palette: PaletteName;
  readonly rimmed: boolean;
}

export interface ImageLayer {
  readonly kind: "image";
  readonly url: string;
  readonly x: number;
  readonly width: number;
  readonly height: number;
  readonly cells: number;
  readonly cell: number;
  readonly faded: boolean;
  readonly flat: PixelColor | null;
}

export type PlannedLayer = GridLayer | ImageLayer;

export interface PixelPlan {
  readonly width: number;
  readonly height: number;
  readonly layers: readonly PlannedLayer[];
}

export type ArtworkSizes = ReadonlyMap<string, ImageSize | null>;

export const OUTLINE_COLOR: PixelColor = "tone";

export const BAND_LAYERS: readonly PixelLayer[] = [
  "waistBand",
  "ankleBand",
  "wristBand",
  "neckBand",
];

export interface CharacterView {
  readonly stage: StageNumber;
  readonly traits: CharacterTraits;
  readonly animation: CharacterAnimation;
  readonly frame: number;
  readonly withScene: boolean;
  readonly outline: boolean;
}

export function characterSize(view: {
  readonly withScene: boolean;
  readonly outline: boolean;
}): ImageSize {
  return view.withScene && !view.outline
    ? { width: SCENE_WIDTH, height: SCENE_HEIGHT }
    : { width: CHARACTER_CELL, height: CHARACTER_CELL };
}

export function characterArtworkUrls(
  view: { readonly withScene: boolean; readonly outline: boolean },
  artwork: CharacterArtwork,
): readonly string[] {
  if (view.outline) {
    return artwork.stage === null ? [] : [artwork.stage];
  }
  return [
    ...(view.withScene && artwork.scene !== null ? [artwork.scene] : []),
    ...(artwork.stage === null ? [] : [artwork.stage]),
    ...artwork.layers.map((layer) => layer.url),
  ];
}

export function badgeArtworkUrls(artwork: BadgeArtwork): readonly string[] {
  return [artwork.frame, artwork.pictogram].flatMap((part) =>
    part === null ? [] : [part.url],
  );
}

function allSettled(urls: readonly string[], sizes: ArtworkSizes): boolean {
  return urls.every((url) => sizes.has(url));
}

function sizeOf(url: string | null, sizes: ArtworkSizes): ImageSize | null {
  return url === null ? null : (sizes.get(url) ?? null);
}

function gridLayer(grid: PixelGrid, x = 0): GridLayer {
  return { kind: "grid", grid, x, palette: "scene", rimmed: false };
}

function figureLayer(grid: PixelGrid, x: number, rimmed: boolean): GridLayer {
  return { kind: "grid", grid, x, palette: "figure", rimmed };
}

function wholeImage(
  url: string,
  width: number,
  height: number,
  x = 0,
): ImageLayer {
  return {
    kind: "image",
    url,
    x,
    width,
    height,
    cells: 1,
    cell: 0,
    faded: false,
    flat: null,
  };
}

function sheetImage(
  url: string,
  size: ImageSize,
  wanted: SheetFrame,
  x: number,
): ImageLayer {
  const cells = sheetCells(size, CHARACTER_CELL, CHARACTER_CELL);
  return {
    ...wholeImage(url, CHARACTER_CELL, CHARACTER_CELL, x),
    cells,
    cell: sheetCellIndex(cells, wanted),
  };
}

function withoutLayeredTraits(
  traits: CharacterTraits,
  layered: readonly LayeredTrait[],
): CharacterTraits {
  const resting = (trait: LayeredTrait): boolean => layered.includes(trait);
  return {
    activity: traits.activity,
    sleep: resting("sleep") ? RESTING_TRAITS.sleep : traits.sleep,
    weight: resting("weight") ? RESTING_TRAITS.weight : traits.weight,
    social: resting("social") ? RESTING_TRAITS.social : traits.social,
    gym: resting("gym") ? RESTING_TRAITS.gym : traits.gym,
    learning: resting("learning") ? RESTING_TRAITS.learning : traits.learning,
  };
}

function overDrawnStage(traits: CharacterTraits): CharacterTraits {
  return {
    ...RESTING_TRAITS,
    activity: traits.activity,
    sleep: traits.sleep,
    learning: traits.learning,
  };
}

function outlinePlan(
  view: CharacterView,
  stage: { readonly url: string; readonly size: ImageSize } | null,
): PixelPlan {
  const layer: PlannedLayer =
    stage === null
      ? gridLayer(
          drawCharacterCell({
            stage: view.stage,
            traits: RESTING_TRAITS,
            ground: false,
          }).flat(OUTLINE_COLOR),
        )
      : {
          ...sheetImage(
            stage.url,
            stage.size,
            { animation: "idle", frame: 0, speed: RESTING_TRAITS.activity },
            0,
          ),
          flat: OUTLINE_COLOR,
        };
  return { width: CHARACTER_CELL, height: CHARACTER_CELL, layers: [layer] };
}

export function planCharacter(
  view: CharacterView,
  artwork: CharacterArtwork,
  sizes: ArtworkSizes,
): PixelPlan | null {
  if (!allSettled(characterArtworkUrls(view, artwork), sizes)) {
    return null;
  }
  const stageSize = sizeOf(artwork.stage, sizes);
  const stage =
    artwork.stage === null || stageSize === null
      ? null
      : { url: artwork.stage, size: stageSize };
  if (view.outline) {
    return outlinePlan(view, stage);
  }
  const { width, height } = characterSize(view);
  const x = view.withScene ? SCENE_CHARACTER_OFFSET : 0;
  const wanted: SheetFrame = {
    animation: view.animation,
    frame: view.frame,
    speed: view.traits.activity,
  };
  const drawnLayers = artwork.layers.flatMap((layer) => {
    const size = sizeOf(layer.url, sizes);
    return size === null ? [] : [{ ...layer, size }];
  });
  const layered = drawnLayers.map((layer) => layer.trait);
  const layers: PlannedLayer[] = [];

  if (!view.withScene) {
    layers.push(gridLayer(drawGround(CHARACTER_CELL)));
  } else if (artwork.scene !== null && sizeOf(artwork.scene, sizes) !== null) {
    layers.push(wholeImage(artwork.scene, SCENE_WIDTH, SCENE_HEIGHT));
  } else {
    layers.push(gridLayer(drawScene(view.stage)));
  }

  if (stage === null) {
    if (view.animation === "idle") {
      layers.push(gridLayer(drawProp(view.stage), x));
    }
    layers.push(
      figureLayer(
        drawCharacter({
          stage: view.stage,
          traits: withoutLayeredTraits(view.traits, layered),
          animation: view.animation,
          frame: view.frame,
        }).grid,
        x,
        true,
      ),
    );
  } else {
    const image = sheetImage(stage.url, stage.size, wanted, x);
    const shown = sheetFrameShown(image.cells, wanted);
    const traits = withoutLayeredTraits(overDrawnStage(view.traits), layered);
    const kept: PixelLayer[] = [
      ...BAND_LAYERS,
      "glasses",
      ...(traits.sleep === RESTING_TRAITS.sleep ? [] : (["eyes"] as const)),
    ];
    layers.push(
      image,
      figureLayer(
        drawCharacter({
          stage: view.stage,
          traits,
          animation: shown.animation,
          frame: shown.frame,
        }).grid.only(kept),
        x,
        false,
      ),
    );
  }

  for (const layer of drawnLayers) {
    layers.push(sheetImage(layer.url, layer.size, wanted, x));
  }
  return { width, height, layers };
}

export function planBadge(
  badge: BadgeIdentity,
  artwork: BadgeArtwork,
  sizes: ArtworkSizes,
): PixelPlan | null {
  if (!allSettled(badgeArtworkUrls(artwork), sizes)) {
    return null;
  }
  const drawn = (part: BadgePartArtwork | null): ImageLayer | null =>
    part === null || sizeOf(part.url, sizes) === null
      ? null
      : { ...wholeImage(part.url, BADGE_CELL, BADGE_CELL), faded: part.faded };
  return {
    width: BADGE_CELL,
    height: BADGE_CELL,
    layers: [
      drawn(artwork.frame) ??
        gridLayer(drawBadgeFrame(badge.category, badge.tier, badge.locked)),
      drawn(artwork.pictogram) ??
        gridLayer(
          drawPictogram(
            badge.category,
            pictogramOf(badge.family),
            badge.locked,
          ),
        ),
    ],
  };
}

export function planChest(
  frame: number,
  url: string | null,
  sizes: ArtworkSizes,
): PixelPlan | null {
  if (url !== null && !sizes.has(url)) {
    return null;
  }
  const size = sizeOf(url, sizes);
  const shown = chestFrame(Math.round(frame));
  const cells = size === null ? 1 : sheetCells(size, CHEST_CELL, CHEST_CELL);
  return {
    width: CHEST_CELL,
    height: CHEST_CELL,
    layers: [
      url === null || size === null
        ? gridLayer(drawChest(shown))
        : {
            ...wholeImage(url, CHEST_CELL, CHEST_CELL),
            cells,
            cell: cells >= CHEST_FRAMES ? shown : 0,
          },
    ],
  };
}

export function planCoin(
  url: string | null,
  sizes: ArtworkSizes,
): PixelPlan | null {
  if (url !== null && !sizes.has(url)) {
    return null;
  }
  return {
    width: COIN_CELL,
    height: COIN_CELL,
    layers: [
      url === null || sizeOf(url, sizes) === null
        ? gridLayer(drawCoin())
        : wholeImage(url, COIN_CELL, COIN_CELL),
    ],
  };
}
