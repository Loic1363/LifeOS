import type { RoadPosition } from "./track-lines.js";

export interface RoadCity {
  readonly name: string;
  readonly country: string | null;
}

function trimmedOrNull(text: string | null): string | null {
  const trimmed = text?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
}

export function citiesPassed(
  positions: readonly RoadPosition[],
): readonly RoadCity[] {
  const seen = new Set<string>();
  const cities: RoadCity[] = [];
  const inTimeOrder = [...positions].sort(
    (left, right) => left.at.getTime() - right.at.getTime(),
  );
  for (const position of inTimeOrder) {
    const name = trimmedOrNull(position.city);
    if (name === null) {
      continue;
    }
    const country = trimmedOrNull(position.country);
    const key = JSON.stringify([name, country]);
    if (!seen.has(key)) {
      seen.add(key);
      cities.push({ name, country });
    }
  }
  return cities;
}
