import {
  contrastPairsBetween,
  shortfallsOf,
  type ContrastPair,
  type ContrastShortfall,
} from "../theme-contrast";
import type { StudioColors } from "./studio-tokens";

type Named = readonly (readonly [string, string])[];

function textPairs(colors: StudioColors): readonly ContrastPair[] {
  const { current, pill } = colors;
  const surfaces: Named = [
    ["the window", colors.window],
    ["the raised surface", colors.raised],
    ["a control", colors.control],
  ];
  return [
    ...contrastPairsBetween("text", "text", colors.text, surfaces),
    ...contrastPairsBetween("text", "secondary text", colors.secondary, [
      ...surfaces,
      ["the track", colors.track],
    ]),
    ...contrastPairsBetween("text", "text on coral", colors.onCoral, [
      ["coral", colors.coral],
    ]),
    ...contrastPairsBetween("text", "coral text", colors.coralText, surfaces),
    ...contrastPairsBetween("text", "green text", colors.green, surfaces),
    ...contrastPairsBetween("text", "alert text", colors.alert, surfaces),
    ...contrastPairsBetween("text", "worse value", colors.worse, surfaces),
    ...contrastPairsBetween("text", "worse pill", colors.worsePill.text, [
      ["its fill", colors.worsePill.surface],
    ]),
    ...contrastPairsBetween("text", "current entry", current.text, [
      ["its fill", current.surface],
    ]),
    ...contrastPairsBetween(
      "text",
      "count of the current entry",
      current.count,
      [["its fill", current.surface]],
    ),
    ...Object.entries(pill).flatMap(([tone, pair]) =>
      contrastPairsBetween("text", `${tone} pill`, pair.text, [
        ["its fill", pair.surface],
      ]),
    ),
  ];
}

function dayMarksOf({ matrix, dot }: StudioColors): Named {
  return [
    ...Object.entries(matrix.drinks).map(
      ([level, color]) => [`day with drinks, level ${level}`, color] as const,
    ),
    ...Object.entries(matrix.amount).map(
      ([level, color]) => [`amount of a day, level ${level}`, color] as const,
    ),
    ["day with drinks beside a stretch", matrix.drank],
    ["alcohol-free day", matrix.free],
    ["day of the current stretch", matrix.stretch],
    ["drink", dot.drink],
    ["drink over the limit", dot.over],
  ];
}

function markPairs(colors: StudioColors): readonly ContrastPair[] {
  const blocks: Named = [
    ["the window", colors.window],
    ["the raised surface", colors.raised],
  ];
  const tracks: Named = [
    ["the low end of the track", colors.trackLow],
    ["the high end of the track", colors.trackHigh],
  ];
  return [
    ...contrastPairsBetween("mark", "coral fill", colors.coral, [
      ["the window", colors.window],
    ]),
    ...contrastPairsBetween("mark", "coral mark", colors.coralMark, [
      ...blocks,
      ...tracks,
      ["the ring track", colors.track],
    ]),
    ...contrastPairsBetween(
      "mark",
      "low end of a coral column",
      colors.coralMarkLow,
      [["the low end of the track", colors.trackLow]],
    ),
    ...contrastPairsBetween("mark", "column", colors.column, tracks),
    ...contrastPairsBetween("mark", "thin column", colors.thin, blocks),
    ...contrastPairsBetween("mark", "green mark", colors.green, blocks),
    ...Object.entries(colors.stage).flatMap(([stage, color]) =>
      contrastPairsBetween("mark", `${stage} sleep`, color, blocks),
    ),
    ...dayMarksOf(colors).flatMap(([name, color]) =>
      contrastPairsBetween("mark", name, color, [
        ["the window", colors.window],
      ]),
    ),
  ];
}

export function studioContrastPairsOf(
  colors: StudioColors,
): readonly ContrastPair[] {
  return [...textPairs(colors), ...markPairs(colors)];
}

export function studioContrastShortfallsOf(
  colors: StudioColors,
): readonly ContrastShortfall[] {
  return shortfallsOf(studioContrastPairsOf(colors));
}
