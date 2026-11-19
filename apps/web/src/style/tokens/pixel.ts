export const pixelColorNames = [
  "paper",
  "ink",
  "dark",
  "shade",
  "tone",
  "mist",
  "ground",
  "body",
  "sleep",
  "activity",
  "social",
  "learning",
  "gym",
  "drinks",
] as const;

export type PixelColorName = (typeof pixelColorNames)[number];
