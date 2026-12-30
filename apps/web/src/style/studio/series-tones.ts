import { areaNames, type AreaName } from "../tokens/areas";
import type { Theme } from "../tokens/theme";

export type SeriesTone = AreaName | "neutral";

export const SERIES_TONES: readonly SeriesTone[] = [...areaNames, "neutral"];

type TokenName = `--${string}`;

const NEUTRAL_TOKEN: TokenName = "--color-marker-neutral";

export function seriesToneToken(tone: SeriesTone): TokenName {
  return tone === "neutral" ? NEUTRAL_TOKEN : `--color-area-${tone}-accent`;
}

export function seriesToneColor(tone: SeriesTone): string {
  return `var(${seriesToneToken(tone)})`;
}

export function seriesToneValueIn(theme: Theme, tone: SeriesTone): string {
  return tone === "neutral"
    ? theme.color.marker.neutral
    : theme.color.area[tone].accent;
}
