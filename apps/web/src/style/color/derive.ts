import { areaNames, type AreaName } from "../tokens/areas";
import type { AreaColors, ThemeHatch } from "../tokens/theme";
import { mixColors } from "./mix";

export const TILE_TINT_SHARE = 0.62;

export type TileTints = Readonly<Record<AreaName | "neutral", string>>;

export function tileTintsOf(
  areas: Readonly<Record<AreaName, AreaColors>>,
  neutralTint: string,
  raisedSurface: string,
): TileTints {
  const tileTintOf = (tint: string): string =>
    mixColors(tint, raisedSurface, TILE_TINT_SHARE);
  return Object.fromEntries([
    ...areaNames.map((area) => [area, tileTintOf(areas[area].tint)]),
    ["neutral", tileTintOf(neutralTint)],
  ]) as Record<AreaName | "neutral", string>;
}

export function hatchPattern(ground: string, line: string): string {
  return `repeating-linear-gradient(135deg, ${ground} 0 7px, ${line} 7px 8px)`;
}

export function hatchPatternsOf(hatch: ThemeHatch): {
  readonly surface: string;
  readonly track: string;
} {
  return {
    surface: hatchPattern(hatch.ground, hatch.line),
    track: hatchPattern(hatch.ground, hatch.trackLine),
  };
}
