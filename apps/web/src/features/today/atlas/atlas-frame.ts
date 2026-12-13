export type AtlasFrameSpan = "split" | "stacked";

export type AtlasHeroSpan = "wide" | "regular" | "narrow";

export interface AtlasFrameLimits {
  readonly atlasSplit: number;
}

export interface AtlasHeroLimits {
  readonly atlasHeroWide: number;
  readonly atlasHeroNarrow: number;
}

export function atlasFrameSpanAt(
  width: number,
  limits: AtlasFrameLimits,
): AtlasFrameSpan {
  return width > 0 && width < limits.atlasSplit ? "stacked" : "split";
}

export function atlasHeroSpanAt(
  width: number,
  limits: AtlasHeroLimits,
): AtlasHeroSpan {
  if (width === 0 || width >= limits.atlasHeroWide) {
    return "wide";
  }
  return width < limits.atlasHeroNarrow ? "narrow" : "regular";
}

export const KEY_FIGURE_COLUMNS: Readonly<Record<AtlasHeroSpan, number>> = {
  wide: 5,
  regular: 3,
  narrow: 2,
};
