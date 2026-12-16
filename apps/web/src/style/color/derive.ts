import { areaNames, type AreaName } from "../tokens/areas";
import type { AreaColors, AreaStrengths, ThemeHatch } from "../tokens/theme";
import { mixColors } from "./mix";

export interface StrengthShares {
  readonly second: number;
  readonly third: number;
  readonly fourth: number;
}

export function areaStrengthsOf(
  areas: Readonly<Record<AreaName, AreaColors>>,
  neutral: string,
  ground: string,
  shares: StrengthShares,
): Readonly<Record<AreaName | "neutral", AreaStrengths>> {
  const strengthsOf = (accent: string): AreaStrengths => ({
    second: mixColors(accent, ground, shares.second),
    third: mixColors(accent, ground, shares.third),
    fourth: mixColors(accent, ground, shares.fourth),
  });
  return Object.fromEntries([
    ...areaNames.map((area) => [area, strengthsOf(areas[area].accent)]),
    ["neutral", strengthsOf(neutral)],
  ]) as Record<AreaName | "neutral", AreaStrengths>;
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
