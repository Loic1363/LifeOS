import {
  contrastPairsBetween,
  contrastPairsOf,
  shortfallsOf,
  type ContrastPair,
  type ContrastShortfall,
} from "../theme-contrast";
import { areaNames } from "../tokens/areas";
import type { Theme } from "../tokens/theme";
import type { ContrastException } from "./studio-tabs-contrast";
import type { StudioTodayColors } from "./studio-today-tokens";

export const ON_ITS_TRACK = "its track";

const MAP_PAIR = "map ";

export const studioTodayContrastException: ContrastException = {
  mark: `an area arc or target line on ${ON_ITS_TRACK}`,
  required: 2.7,
  reason:
    "The track under a pillar ring or a target line is a quiet guide, one step off the page. The arc and the line keep 3 : 1 against the page around them, and the share they draw is written beside them, so a light area color may stay under 3 : 1 against its own track.",
};

type Named = readonly (readonly [string, string])[];

export function studioTodayContrastPairsOf(
  theme: Theme,
  colors: StudioTodayColors,
): readonly ContrastPair[] {
  const page: Named = [["the page", theme.color.surface.canvas]];
  const { map } = colors;
  const mapSurfaces: Named = [
    ["the map ground", map.ground],
    ["the map water", map.water],
    ["the map green", map.green],
    ["the map road", map.road],
  ];
  const marksOnPage: Named = [
    ["week bar", colors.weekBar],
    ["week bar of the day shown", colors.weekBarToday],
    ["sparkline", colors.sparkline],
    ["tick", colors.check],
    ["edge of an open tick", colors.checkEdge],
  ];
  const marksOnMap: Named = [
    ["route", colors.route],
    ["edge of a place", colors.placeEdge],
    ["home", colors.home],
  ];
  return [
    ...contrastPairsOf({ ...theme, map }).filter(({ name }) =>
      name.startsWith(MAP_PAIR),
    ),
    ...marksOnPage.flatMap(([name, color]) =>
      contrastPairsBetween("mark", name, color, page),
    ),
    ...marksOnMap.flatMap(([name, color]) =>
      contrastPairsBetween("mark", name, color, mapSurfaces),
    ),
    ...contrastPairsBetween("text", "place name", colors.placeLabel, [
      ...mapSurfaces,
    ]),
    ...contrastPairsBetween("mark", "tick mark", colors.onCheck, [
      ["the tick", colors.check],
    ]),
    ...areaNames.flatMap((area) =>
      contrastPairsBetween(
        "mark",
        `${area} arc`,
        theme.color.area[area].accent,
        [...page, [ON_ITS_TRACK, colors.track]],
      ),
    ),
  ];
}

export function studioTodayContrastShortfallsOf(
  theme: Theme,
  colors: StudioTodayColors,
): readonly ContrastShortfall[] {
  return shortfallsOf(studioTodayContrastPairsOf(theme, colors)).filter(
    ({ kind, on, ratio }) =>
      !(
        kind === "mark" &&
        on === ON_ITS_TRACK &&
        ratio >= studioTodayContrastException.required
      ),
  );
}
