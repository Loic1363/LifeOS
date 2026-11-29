import type { ThemeHatch } from "../tokens/theme";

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
