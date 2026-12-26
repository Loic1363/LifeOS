import {
  customPropertiesOf,
  fontShorthandOf,
  type CustomProperties,
} from "../custom-properties";
import { cubicBezierCss } from "../motion/cubic-bezier";
import type { Theme, ThemeScheme } from "../tokens/theme";
import {
  studioTabsColorsOf,
  studioTabsEasings,
  studioTabsFactors,
  studioTabsLayout,
  studioTabsMotionMs,
  studioTabsRadiiPx,
  studioTabsSizesPx,
  studioTabsTextStyles,
  type StudioTabsArea,
  type StudioTabsColors,
} from "./studio-tabs-tokens";
import type { CubicBezierPoints, TextStyle } from "../tokens/scale";
import {
  studioTodayColorsOf,
  studioTodayEasings,
  studioTodayMotionMs,
  studioTodaySizesPx,
  studioTodayTextStyles,
  studioTodayShares,
  type StudioTodayColors,
} from "./studio-today-tokens";
import {
  studioDarkColors,
  studioLightColors,
  studioRadiiPx,
  studioSizesPx,
  studioTextStyles,
  studioWideDarkColors,
  studioWideLightColors,
  type StudioColors,
} from "./studio-tokens";

export interface StudioLook<Colors extends StudioColors = StudioColors> {
  readonly theme: Theme;
  readonly colors: Colors;
  readonly properties: CustomProperties;
}

interface StudioMeasures {
  readonly text: Readonly<Record<string, TextStyle>>;
  readonly sizes: Readonly<Record<string, number>>;
  readonly radii: Readonly<Record<string, number>>;
  readonly layout?: Readonly<Record<string, string>>;
  readonly motionMs?: Readonly<Record<string, number>>;
  readonly easings?: Readonly<Record<string, CubicBezierPoints>>;
  readonly factors?: Readonly<Record<string, number>>;
}

const WINDOW_MEASURES: StudioMeasures = {
  text: studioTextStyles,
  sizes: studioSizesPx,
  radii: studioRadiiPx,
};

const TABS_MEASURES: StudioMeasures = {
  text: studioTabsTextStyles,
  sizes: studioTabsSizesPx,
  radii: studioTabsRadiiPx,
  layout: studioTabsLayout,
  motionMs: studioTabsMotionMs,
  easings: studioTabsEasings,
  factors: studioTabsFactors,
};

const TODAY_MEASURES: StudioMeasures = {
  text: studioTodayTextStyles,
  sizes: studioTodaySizesPx,
  radii: {},
  motionMs: studioTodayMotionMs,
  easings: studioTodayEasings,
  factors: studioTodayShares,
};

const PHONE_COLORS: Readonly<Record<ThemeScheme, StudioColors>> = {
  dark: studioDarkColors,
  light: studioLightColors,
};

const WIDE_COLORS: Readonly<Record<ThemeScheme, StudioColors>> = {
  dark: studioWideDarkColors,
  light: studioWideLightColors,
};

function studioColorsOf(theme: Theme, onPhone: boolean): StudioColors {
  return (onPhone ? PHONE_COLORS : WIDE_COLORS)[theme.scheme];
}

const pixels = (value: number): string => `${String(value)}px`;

const milliseconds = (value: number): string => `${String(value)}ms`;

function convertedValues<Value>(
  values: Readonly<Record<string, Value>>,
  convert: (value: Value) => string,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(values).map(([name, value]) => [name, convert(value)]),
  );
}

function studioThemeOf(theme: Theme, colors: StudioColors): Theme {
  return {
    ...theme,
    color: {
      ...theme.color,
      surface: {
        ...theme.color.surface,
        topbar: colors.window,
        canvas: colors.window,
        raised: colors.raised,
        hover: colors.control,
        band: colors.window,
      },
      hairline: colors.line,
      hairlineSoft: colors.line,
      borderControl: colors.edge,
      text: {
        ...theme.color.text,
        primary: colors.text,
        secondary: colors.text,
        muted: colors.secondary,
      },
      focusRing: colors.text,
      headline: {
        positive: colors.green,
        negative: colors.alert,
        neutral: colors.text,
      },
    },
    chart: {
      ...theme.chart,
      lineColor: colors.column,
      bar: colors.thin,
      barEmphasis: colors.coralMark,
      stackStrongest: colors.stage.deep,
      stackStrong: colors.stage.rem,
      stackSoft: colors.stage.light,
      stackSoftest: colors.stage.awake,
      markerColor: colors.text,
      referenceColor: colors.secondary,
      gridline: colors.line,
      progressTrack: colors.track,
      progressFill: colors.text,
      progressMuted: colors.column,
    },
  };
}

function studioPropertiesOf(
  theme: Theme,
  colors: object,
  measures: StudioMeasures,
  prefix = "studio",
): CustomProperties {
  const text = Object.fromEntries(
    Object.entries(measures.text).map(([name, style]) => [
      name,
      fontShorthandOf(style, theme.scale.fontFamilies),
    ]),
  );
  return {
    ...customPropertiesOf(`${prefix}-color`, colors),
    ...customPropertiesOf(`${prefix}-text`, text),
    ...customPropertiesOf(
      `${prefix}-size`,
      convertedValues(measures.sizes, pixels),
    ),
    ...customPropertiesOf(
      `${prefix}-radius`,
      convertedValues(measures.radii, pixels),
    ),
    ...customPropertiesOf(`${prefix}-layout`, measures.layout ?? {}),
    ...customPropertiesOf(
      `${prefix}-motion`,
      convertedValues(measures.motionMs ?? {}, milliseconds),
    ),
    ...customPropertiesOf(
      `${prefix}-ease`,
      convertedValues(measures.easings ?? {}, cubicBezierCss),
    ),
    ...customPropertiesOf(
      `${prefix}-factor`,
      convertedValues(measures.factors ?? {}, String),
    ),
  };
}

function lookWith<Colors extends StudioColors>(
  theme: Theme,
  colors: Colors,
  measures: StudioMeasures,
): StudioLook<Colors> {
  return {
    theme: studioThemeOf(theme, colors),
    colors,
    properties: studioPropertiesOf(theme, colors, measures),
  };
}

export function studioLookOf(theme: Theme, onPhone = false): StudioLook {
  return lookWith(theme, studioColorsOf(theme, onPhone), WINDOW_MEASURES);
}

export function studioTabsLookOf(
  theme: Theme,
  area?: StudioTabsArea,
): StudioLook<StudioTabsColors> {
  return lookWith(theme, studioTabsColorsOf(theme.scheme, area), TABS_MEASURES);
}

export interface StudioTodayLook {
  readonly theme: Theme;
  readonly colors: StudioTodayColors;
  readonly properties: CustomProperties;
}

export function studioTodayLookOf(theme: Theme): StudioTodayLook {
  const colors = studioTodayColorsOf(theme.scheme);
  const { map, ...marks } = colors;
  return {
    theme: { ...theme, map },
    colors,
    properties: studioPropertiesOf(
      theme,
      marks,
      TODAY_MEASURES,
      "studio-today",
    ),
  };
}
