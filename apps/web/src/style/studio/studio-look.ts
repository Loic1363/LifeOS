import {
  customPropertiesOf,
  fontShorthandOf,
  type CustomProperties,
} from "../custom-properties";
import { cubicBezierCss } from "../motion/cubic-bezier";
import type { Theme, ThemeScheme } from "../tokens/theme";
import {
  studioTabsDarkColors,
  studioTabsEasings,
  studioTabsFactors,
  studioTabsLayout,
  studioTabsLightColors,
  studioTabsMotionMs,
  studioTabsRadiiPx,
  studioTabsSizesPx,
  studioTabsTextStyles,
  type StudioTabsColors,
} from "./studio-tabs-tokens";
import type { CubicBezierPoints, TextStyle } from "../tokens/scale";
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

const TABS_COLORS: Readonly<Record<ThemeScheme, StudioTabsColors>> = {
  dark: studioTabsDarkColors,
  light: studioTabsLightColors,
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
  colors: StudioColors,
  measures: StudioMeasures,
): CustomProperties {
  const text = Object.fromEntries(
    Object.entries(measures.text).map(([name, style]) => [
      name,
      fontShorthandOf(style, theme.scale.fontFamilies),
    ]),
  );
  return {
    ...customPropertiesOf("studio-color", colors),
    ...customPropertiesOf("studio-text", text),
    ...customPropertiesOf(
      "studio-size",
      convertedValues(measures.sizes, pixels),
    ),
    ...customPropertiesOf(
      "studio-radius",
      convertedValues(measures.radii, pixels),
    ),
    ...customPropertiesOf("studio-layout", measures.layout ?? {}),
    ...customPropertiesOf(
      "studio-motion",
      convertedValues(measures.motionMs ?? {}, milliseconds),
    ),
    ...customPropertiesOf(
      "studio-ease",
      convertedValues(measures.easings ?? {}, cubicBezierCss),
    ),
    ...customPropertiesOf(
      "studio-factor",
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

export function studioTabsLookOf(theme: Theme): StudioLook<StudioTabsColors> {
  return lookWith(theme, TABS_COLORS[theme.scheme], TABS_MEASURES);
}
