import { cubicBezierCss } from "./motion/cubic-bezier";
import {
  spacingSteps,
  stickyTopsPx,
  type TextStyle,
  type ThemeScale,
} from "./tokens/scale";
import type { Theme } from "./tokens/theme";

export type CustomPropertyName = `--${string}`;

export type CustomProperties = Readonly<Record<CustomPropertyName, string>>;

export type ThemeAttributeName =
  "data-theme" | "data-card-surface" | "data-chart-curve";

export type ThemeAttributes = Readonly<Record<ThemeAttributeName, string>>;

const kebabCase = (name: string): string =>
  name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

const px = (value: number): string => `${String(value)}px`;

const milliseconds = (duration: number): string => `${String(duration)}ms`;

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

export function customPropertiesOf(
  prefix: string,
  tokens: object,
): CustomProperties {
  return Object.fromEntries(flatten(prefix, tokens));
}

export function fontShorthandOf(
  style: TextStyle,
  families: ThemeScale["fontFamilies"],
): string {
  return `${String(style.weight)} ${px(style.sizePx)}/${px(style.lineHeightPx)} ${families[style.family]}`;
}

const mapValues = <Value>(
  record: Readonly<Record<string, Value>>,
  convert: (value: Value) => string,
): Record<string, string> =>
  Object.fromEntries(
    Object.entries(record).map(([key, value]) => [key, convert(value)]),
  );

export function toCustomProperties(theme: Theme): CustomProperties {
  const { scale } = theme;
  const fontShorthand = (style: TextStyle): string =>
    fontShorthandOf(style, scale.fontFamilies);
  const spacing: Record<string, string> = Object.fromEntries(
    spacingSteps.map((step) => [String(step), px(step * scale.spacingUnitPx)]),
  );
  return Object.fromEntries([
    ...flatten("font", scale.fontFamilies),
    ...flatten("text", mapValues(scale.textStyles, fontShorthand)),
    ...flatten("space", spacing),
    ...flatten("radius", mapValues(scale.radiiPx, px)),
    ...flatten("border", mapValues(scale.borderWidthsPx, px)),
    ...flatten("size", mapValues(scale.sizesPx, px)),
    ...flatten("gutter", mapValues(scale.gutterPx, px)),
    ...flatten("sticky-top", mapValues(stickyTopsPx(scale), px)),
    ...flatten("motion", mapValues(scale.motionMilliseconds, milliseconds)),
    ...flatten("ease", mapValues(scale.easings, cubicBezierCss)),
    ...flatten("opacity", scale.opacities),
    ...flatten("proportion", scale.proportions),
    ...flatten("color", theme.color),
    ...flatten("hatch", theme.hatch),
    ...flatten("surface", theme.surface),
    ...flatten("chart", theme.chart),
    ...flatten("chart", mapValues(scale.chartMetricsPx, px)),
    ...flatten("calendar", mapValues(scale.calendarMetricsPx, px)),
    ...flatten("figure", theme.figure),
    ...flatten("color-map", theme.map),
    ...flatten("map", mapValues(scale.mapMetricsPx, px)),
    ...flatten("shadow", theme.shadow),
  ]);
}

export function themeAttributes(theme: Theme): ThemeAttributes {
  return {
    "data-theme": theme.id,
    "data-card-surface": theme.variants.cardSurface,
    "data-chart-curve": theme.variants.chartCurve,
  };
}

export function applyTheme(theme: Theme, root: HTMLElement): void {
  for (const [name, value] of Object.entries(toCustomProperties(theme))) {
    root.style.setProperty(name, value);
  }
  for (const [name, value] of Object.entries(themeAttributes(theme))) {
    root.setAttribute(name, value);
  }
  root.style.colorScheme = theme.scheme;
  root.style.backgroundColor = theme.color.surface.canvas;
}
