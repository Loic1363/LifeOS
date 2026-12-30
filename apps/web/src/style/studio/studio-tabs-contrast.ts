import {
  contrastPairsBetween,
  shortfallsOf,
  type ContrastPair,
  type ContrastShortfall,
} from "../theme-contrast";
import { studioContrastPairsOf } from "./studio-contrast";
import type { AreaAccent, StudioTabsColors } from "./studio-tabs-tokens";

export interface ContrastException {
  readonly mark: string;
  readonly required: number;
  readonly reason: string;
}

const ALCOHOL_FREE_DAY = "alcohol-free day";

const LOWEST_AMOUNT = "amount of a day, level one";

export const studioContrastExceptions: readonly ContrastException[] = [
  {
    mark: ALCOHOL_FREE_DAY,
    required: 1.4,
    reason:
      "The dark slate of direction B stays quiet behind the days with drinks. An alcohol-free day is a filled square and a day that is not logged an outlined one, so their shapes already tell them apart.",
  },
  {
    mark: LOWEST_AMOUNT,
    required: 1.9,
    reason:
      "The lowest slate of an amount stays quiet under the three levels above it, which keep 3 : 1. The box of each day gives its amount.",
  },
];

export function studioTabsContrastPairsOf(
  colors: StudioTabsColors,
): readonly ContrastPair[] {
  const { closedTab, ground, hoveredTab, matrix, mini, tabName, window } =
    colors;
  const drinks: Readonly<Record<string, string>> = matrix.drinks;
  const energies: Readonly<Record<string, string>> = { ...matrix.energy };
  const numbers: Readonly<Record<string, string>> = matrix.number;
  const sleeps: Readonly<Record<string, string>> = { ...matrix.sleep };
  const shortfalls: Readonly<Record<string, string>> = {
    ...colors.shortfall,
  };
  const sleepNumbers: Readonly<Record<string, string>> = {
    ...matrix.sleepNumber,
  };
  const socials: Readonly<Record<string, string>> = { ...matrix.social };
  const socialNumbers: Readonly<Record<string, string>> = {
    ...matrix.socialNumber,
  };
  const people: Readonly<Record<string, string>> = { ...colors.person.fill };
  const onPanel = (name: string, color: string): readonly ContrastPair[] =>
    contrastPairsBetween("mark", name, color, [["the panel", window]]);
  return [
    ...studioContrastPairsOf(colors),
    ...[
      ["text", colors.text] as const,
      ["secondary text", colors.secondary] as const,
    ].flatMap(([name, color]) =>
      contrastPairsBetween("text", name, color, [
        ["the ground of the page", ground],
        ["a closed tab", closedTab],
        ["a hovered tab", hoveredTab],
      ]),
    ),
    ...Object.entries(tabName).flatMap(([accent, color]) =>
      contrastPairsBetween("text", `${accent} name of a tab`, color, [
        ["a closed tab", closedTab],
        ["a hovered tab", hoveredTab],
      ]),
    ),
    ...Object.entries(numbers).flatMap(([level, color]) =>
      contrastPairsBetween("text", `number of drinks, level ${level}`, color, [
        ["its square", drinks[level] ?? color],
      ]),
    ),
    ...Object.entries(energies).flatMap(([level, color]) =>
      onPanel(`energy of a day, level ${level}`, color),
    ),
    ...Object.entries(sleeps).flatMap(([level, color]) =>
      onPanel(`sleep of a night, level ${level}`, color),
    ),
    ...Object.entries(sleepNumbers).flatMap(([level, color]) =>
      contrastPairsBetween("text", `number of a night, level ${level}`, color, [
        ["its square", sleeps[level] ?? color],
      ]),
    ),
    ...Object.entries(socials).flatMap(([level, color]) =>
      contrastPairsBetween("mark", `outings, level ${level}`, color, [
        ["the panel", window],
        ["a closed tab", closedTab],
        ["a hovered tab", hoveredTab],
      ]),
    ),
    ...Object.entries(socialNumbers).flatMap(([level, color]) =>
      contrastPairsBetween("text", `number of outings, level ${level}`, color, [
        ["its square", socials[level] ?? color],
      ]),
    ),
    ...Object.entries(people).flatMap(([index, color]) => [
      ...onPanel(`person ${index}`, color),
      ...contrastPairsBetween(
        "text",
        `initial of person ${index}`,
        colors.person.initial,
        [["its circle", color]],
      ),
    ]),
    ...onPanel("person not seen for over 30 days", colors.warning),
    ...onPanel("weight above the plan corridor", colors.overPlan),
    ...onPanel("day weighed", matrix.weighIn.day),
    ...onPanel("neutral bar", matrix.neutral),
    ...onPanel("day weighed after a drinking day", matrix.weighIn.afterDrinks),
    ...contrastPairsBetween("mark", "marker of a night", matrix.marker.icon, [
      ["its halo", matrix.marker.halo],
    ]),
    ...[
      ["series that go together", colors.insights.together] as const,
      ["series that go opposite ways", colors.insights.opposite] as const,
    ].flatMap(([name, color]) =>
      contrastPairsBetween("mark", name, color, [
        ["the panel", window],
        ["a cell of the matrix", colors.insights.cell],
      ]),
    ),
    ...onPanel("week at its target", matrix.met),
    ...onPanel("score of a past week", colors.weekBars.past),
    ...onPanel("score of the current week", colors.weekBars.current),
    ...Object.entries(shortfalls).flatMap(([level, color]) =>
      onPanel(`night short of the goal, level ${level}`, color),
    ),
    ...onPanel("longest night", colors.records.longest),
    ...onPanel("shortest night", colors.records.shortest),
    ...onPanel("night at the goal", colors.green),
    ...contrastPairsBetween(
      "mark",
      "30-night average",
      colors.records.average,
      [["its halo", window]],
    ),
    ...[
      ["lit square of a tab", mini.lit] as const,
      ["drink in a tab", mini.drink] as const,
      ["today in a tab", matrix.stretch] as const,
    ].flatMap(([name, color]) =>
      contrastPairsBetween("mark", name, color, [
        ["the panel", window],
        ["a closed tab", closedTab],
        ["a hovered tab", hoveredTab],
      ]),
    ),
  ];
}

export function studioTabsContrastShortfallsOf(
  colors: StudioTabsColors,
): readonly ContrastShortfall[] {
  return shortfallsOf(studioTabsContrastPairsOf(colors)).filter(
    ({ kind, name, ratio }) => {
      const exception = studioContrastExceptions.find(
        ({ mark }) => kind === "mark" && mark === name,
      );
      return exception === undefined || ratio < exception.required;
    },
  );
}

export function areaAccentContrastPairsOf(
  accent: AreaAccent,
  colors: StudioTabsColors,
): readonly ContrastPair[] {
  const { closedTab, hoveredTab, window } = colors;
  const surfaces: readonly (readonly [string, string])[] = [
    ["the panel", window],
    ["a closed tab", closedTab],
    ["a hovered tab", hoveredTab],
  ];
  const steps: Readonly<Record<string, string>> = { ...accent.steps };
  const numbers: Readonly<Record<string, string>> = { ...accent.numbers };
  return [
    ...Object.entries(steps).flatMap(([level, color]) =>
      contrastPairsBetween("mark", `accent, level ${level}`, color, surfaces),
    ),
    ...Object.entries(numbers).flatMap(([level, color]) =>
      contrastPairsBetween(
        "text",
        `number on the accent, level ${level}`,
        color,
        [["its square", steps[level] ?? color]],
      ),
    ),
    ...contrastPairsBetween("text", "accent text", accent.text, surfaces),
    ...contrastPairsBetween("text", "text on the accent", accent.ink, [
      ["the accent", colors.coral],
    ]),
    ...contrastPairsBetween(
      "text",
      "accent text on its tint",
      accent.tint.text,
      [["the tint", accent.tint.surface]],
    ),
    ...contrastPairsBetween("text", "count on the tint", accent.tint.count, [
      ["the tint", accent.tint.surface],
    ]),
  ];
}
