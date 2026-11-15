import {
  borderWidthsPx,
  calendarMetricsPx,
  chartMetricsPx,
  fontFamilies,
  gutterPx,
  motion,
  opacities,
  proportions,
  radiiPx,
  sizesPx,
  spacingSteps,
  spacingUnitPx,
  textStyles,
  type TextStyle,
} from "./tokens/scale";
import type { Theme } from "./tokens/theme";

export type CustomPropertyName = `--${string}`;

export type CustomProperties = Readonly<Record<CustomPropertyName, string>>;

const kebabCase = (name: string): string =>
  name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

const px = (value: number): string => `${String(value)}px`;

const fontShorthand = (style: TextStyle): string =>
  `${String(style.weight)} ${px(style.sizePx)}/${px(style.lineHeightPx)} ${fontFamilies[style.family]}`;

function flatten(
  prefix: string,
  tokens: object,
): [CustomPropertyName, string][] {
  return Object.entries(tokens).flatMap(
    ([key, value]: [string, unknown]): [CustomPropertyName, string][] => {
      const name = `${prefix}-${kebabCase(key)}`;
      if (typeof value === "string") {
        return [[`--${name}`, value]];
      }
      if (typeof value === "object" && value !== null) {
        return flatten(name, value);
      }
      throw new Error(`Token "${name}" is neither a value nor a group`);
    },
  );
}

const mapValues = <Value>(
  record: Readonly<Record<string, Value>>,
  convert: (value: Value) => string,
): Record<string, string> =>
  Object.fromEntries(
    Object.entries(record).map(([key, value]) => [key, convert(value)]),
  );

const spacing: Record<string, string> = Object.fromEntries(
  spacingSteps.map((step) => [String(step), px(step * spacingUnitPx)]),
);

export function toCustomProperties(theme: Theme): CustomProperties {
  return Object.fromEntries([
    ...flatten("font", fontFamilies),
    ...flatten("text", mapValues(textStyles, fontShorthand)),
    ...flatten("space", spacing),
    ...flatten("radius", mapValues(radiiPx, px)),
    ...flatten("border", mapValues(borderWidthsPx, px)),
    ...flatten("size", mapValues(sizesPx, px)),
    ...flatten("gutter", mapValues(gutterPx, px)),
    ...flatten("motion", motion),
    ...flatten("opacity", opacities),
    ...flatten("proportion", proportions),
    ...flatten("color", theme.color),
    ...flatten("surface", theme.surface),
    ...flatten("chart", theme.chart),
    ...flatten("chart", mapValues(chartMetricsPx, px)),
    ...flatten("calendar", mapValues(calendarMetricsPx, px)),
  ]);
}

export function applyTheme(theme: Theme, root: HTMLElement): void {
  for (const [name, value] of Object.entries(toCustomProperties(theme))) {
    root.style.setProperty(name, value);
  }
  root.dataset["theme"] = theme.name;
}
