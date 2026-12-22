import {
  customPropertiesOf,
  fontShorthandOf,
  type CustomProperties,
} from "../custom-properties";
import type { Theme, ThemeScheme } from "../tokens/theme";
import {
  studioTabsDarkColors,
  studioTabsLayout,
  studioTabsLightColors,
  studioTabsRadiiPx,
  studioTabsSizesPx,
  studioTabsTextStyles,
  type StudioTabsColors,
} from "./studio-tabs-tokens";
import type { TextStyle } from "../tokens/scale";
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
  const inPixels = (sizes: Readonly<Record<string, number>>) =>
    Object.fromEntries(
      Object.entries(sizes).map(([name, value]) => [name, pixels(value)]),
    );
  return {
    ...customPropertiesOf("studio-color", colors),
    ...customPropertiesOf("studio-text", text),
    ...customPropertiesOf("studio-size", inPixels(measures.sizes)),
    ...customPropertiesOf("studio-radius", inPixels(measures.radii)),
    ...customPropertiesOf("studio-layout", measures.layout ?? {}),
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
