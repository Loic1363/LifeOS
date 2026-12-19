import { contrastRatio } from "./color/contrast";
import { areaNames } from "./tokens/areas";
import type { Theme } from "./tokens/theme";

export const TEXT_CONTRAST = 4.5;
export const MARK_CONTRAST = 3;

export type ContrastKind = "text" | "mark";

export interface ContrastPair {
  readonly kind: ContrastKind;
  readonly name: string;
  readonly color: string;
  readonly on: string;
  readonly surface: string;
}

export interface ContrastShortfall extends ContrastPair {
  readonly ratio: number;
  readonly required: number;
}

type Named = readonly (readonly [string, string])[];

function pairs(
  kind: ContrastKind,
  name: string,
  color: string,
  surfaces: Named,
): ContrastPair[] {
  return surfaces.map(([on, surface]) => ({ kind, name, color, on, surface }));
}

function textPairs(theme: Theme): ContrastPair[] {
  const { color, hatch, map } = theme;
  const surfaces: Named = Object.entries(color.surface).map(
    ([name, value]) => [`the ${name} surface`, value] as const,
  );
  const areaTints: Named = areaNames.map(
    (area) => [`the ${area} tint`, color.area[area].tint] as const,
  );
  const statusSurfaces: Named = Object.entries(color.status).map(
    ([state, status]) =>
      [`the ${state} status surface`, status.surface] as const,
  );
  const neutralTints: Named = [
    ["the neutral calendar tint", color.calendar.neutral.tint],
    ["the neutral card tint", color.card.neutral.tint],
    ["a holiday", color.calendar.holiday],
  ];
  const hatched: Named = [
    ["the hatch ground", hatch.ground],
    ["the hatch line", hatch.line],
    ["the hatch track line", hatch.trackLine],
  ];
  const reading: Named = [
    ["the raised surface", color.surface.raised],
    ["the canvas surface", color.surface.canvas],
    ["the topbar surface", color.surface.topbar],
  ];
  const raised: Named = [["the raised surface", color.surface.raised]];
  return [
    ...pairs("text", "primary text", color.text.primary, [
      ...surfaces,
      ...areaTints,
      ...neutralTints,
      ...statusSurfaces,
    ]),
    ...pairs("text", "secondary text", color.text.secondary, [
      ...surfaces,
      ...areaTints,
      ...neutralTints,
      ...statusSurfaces,
    ]),
    ...pairs("text", "muted text", color.text.muted, [...surfaces, ...hatched]),
    ...pairs("text", "text on the primary action", color.text.onPrimary, [
      ["the primary action", color.action.primary],
      ["the hovered primary action", color.action.primaryHover],
    ]),
    ...pairs("text", "error text", color.feedback.error, reading),
    ...Object.entries(color.delta).flatMap(([direction, delta]) =>
      pairs("text", `${direction} delta text`, delta.text, [
        [`the ${direction} delta surface`, delta.surface],
      ]),
    ),
    ...Object.entries(color.status).flatMap(([state, status]) =>
      pairs("text", `${state} status text`, status.text, [
        [`the ${state} status surface`, status.surface],
        ...raised,
      ]),
    ),
    ...(["positive", "negative", "neutral"] as const).flatMap((tone) =>
      pairs("text", `${tone} headline`, color.headline[tone], raised),
    ),
    ...areaNames.flatMap((area) =>
      pairs("text", `${area} link text`, color.area[area].edge, [
        [`the ${area} tint`, color.area[area].tint],
      ]),
    ),
    ...pairs("text", "neutral calendar link", color.calendar.neutral.edge, [
      ["the neutral calendar tint", color.calendar.neutral.tint],
    ]),
    ...pairs("text", "neutral card link", color.card.neutral.edge, [
      ["the neutral card tint", color.card.neutral.tint],
    ]),
    ...pairs("text", "map label", map.label, [
      ["the map ground", map.ground],
      ["the map water", map.water],
      ["the map green", map.green],
    ]),
    ...pairs("text", "home link text", color.home.edge, [
      ["the home tint", color.home.tint],
    ]),
  ];
}

function markPairs(theme: Theme): ContrastPair[] {
  const { color, chart, figure, map } = theme;
  const pages: Named = [
    ["the raised surface", color.surface.raised],
    ["the canvas surface", color.surface.canvas],
  ];
  const everywhere: Named = [
    ...pages,
    ["the sidebar surface", color.surface.sidebar],
  ];
  const chartMarks: Named = [
    ["chart line", chart.lineColor],
    ["strong chart line", chart.lineStrong],
    ["chart bar", chart.bar],
    ["emphasised chart bar", chart.barEmphasis],
    ["strongest stack segment", chart.stackStrongest],
    ["strong stack segment", chart.stackStrong],
    ["soft stack segment", chart.stackSoft],
    ["softest stack segment", chart.stackSoftest],
    ["chart marker", chart.markerColor],
    ["reference line", chart.referenceColor],
    ["projection line", chart.projectionColor],
    ["outside-corridor line", chart.outsideCorridor],
    ["progress fill", chart.progressFill],
    ["progress over the limit", chart.progressOver],
    ["muted progress fill", chart.progressMuted],
  ];
  return [
    ...areaNames.flatMap((area) =>
      pairs("mark", `${area} square`, color.area[area].accent, [
        ...everywhere,
        [`the ${area} tint`, color.area[area].tint],
      ]),
    ),
    ...pairs("mark", "neutral square", color.marker.neutral, [
      ...everywhere,
      ["the neutral card tint", color.card.neutral.tint],
    ]),
    ...pairs("mark", "home square", color.home.accent, [
      ["the home tint", color.home.tint],
    ]),
    ...pairs("mark", "neutral calendar square", color.calendar.neutral.accent, [
      ...everywhere,
      ["the neutral calendar tint", color.calendar.neutral.tint],
    ]),
    ...chartMarks.flatMap(([name, value]) => pairs("mark", name, value, pages)),
    ...pairs("mark", "progress fill", chart.progressFill, [
      ["the progress track", chart.progressTrack],
    ]),
    ...pairs("mark", "current time line", color.calendar.now, pages),
    ...pairs("mark", "focus ring", color.focusRing, everywhere),
    ...pairs("mark", "icon", color.text.muted, [
      ...everywhere,
      ["the topbar surface", color.surface.topbar],
      ["the hover surface", color.surface.hover],
    ]),
    ...pairs("mark", "illustration outline", color.illustration.detail, pages),
    ...pairs("mark", "gym figure outline", figure.ink, [
      ["the figure fill", figure.paper],
      ...pages,
    ]),
    ...pairs("mark", "gym figure headband", figure.accent, [
      ["the figure fill", figure.paper],
    ]),
    ...pairs("mark", "pixel outline", color.pixel.ink, [
      ["the pixel fill", color.pixel.paper],
      ...pages,
    ]),
    ...pairs("mark", "pixel dark grey", color.pixel.dark, [
      ["the pixel fill", color.pixel.paper],
    ]),
    ...(["track", "marker"] as const).flatMap((mark) =>
      pairs("mark", `map ${mark}`, map[mark], [
        ["the map ground", map.ground],
        ["the map water", map.water],
        ["the map green", map.green],
        ["the map road", map.road],
      ]),
    ),
    ...pairs("mark", "character outline", color.pixelFigure.ink, [
      ["the character fill", color.pixelFigure.paper],
    ]),
    ...pairs("mark", "character dark grey", color.pixelFigure.dark, [
      ["the character fill", color.pixelFigure.paper],
    ]),
  ];
}

export const contrastPairsBetween = pairs;

export function contrastPairsOf(theme: Theme): readonly ContrastPair[] {
  return [...textPairs(theme), ...markPairs(theme)];
}

export function contrastShortfallsOf(
  theme: Theme,
): readonly ContrastShortfall[] {
  return shortfallsOf(contrastPairsOf(theme));
}

export function shortfallsOf(
  compared: readonly ContrastPair[],
): readonly ContrastShortfall[] {
  return compared.flatMap((pair) => {
    const ratio = contrastRatio(pair.color, pair.surface);
    const required = pair.kind === "text" ? TEXT_CONTRAST : MARK_CONTRAST;
    return ratio >= required ? [] : [{ ...pair, ratio, required }];
  });
}
