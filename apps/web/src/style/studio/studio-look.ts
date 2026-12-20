import {
  customPropertiesOf,
  fontShorthandOf,
  type CustomProperties,
} from "../custom-properties";
import type { Theme, ThemeScheme } from "../tokens/theme";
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

export interface StudioLook {
  readonly theme: Theme;
  readonly colors: StudioColors;
  readonly properties: CustomProperties;
}

const PHONE_COLORS: Readonly<Record<ThemeScheme, StudioColors>> = {
  dark: studioDarkColors,
  light: studioLightColors,
};

const WIDE_COLORS: Readonly<Record<ThemeScheme, StudioColors>> = {
  dark: studioWideDarkColors,
  light: studioWideLightColors,
};

function studioColorsOf(theme: Theme, onPhone: boolean): StudioColors {
  return onPhone
    ? PHONE_COLORS[theme.scheme]
    : {
        ...WIDE_COLORS[theme.scheme],
        source: theme.color.surface.sidebar,
      };
}

const pixels = (value: number): string => `${String(value)}px`;

function studioThemeOf(theme: Theme, colors: StudioColors): Theme {
  return {
    ...theme,
    color: {
      ...theme.color,
      surface: {
        sidebar: colors.source,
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
): CustomProperties {
  const text = Object.fromEntries(
    Object.entries(studioTextStyles).map(([name, style]) => [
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
    ...customPropertiesOf("studio-size", inPixels(studioSizesPx)),
    ...customPropertiesOf("studio-radius", inPixels(studioRadiiPx)),
  };
}

export function studioLookOf(theme: Theme, onPhone = false): StudioLook {
  const colors = studioColorsOf(theme, onPhone);
  return {
    theme: studioThemeOf(theme, colors),
    colors,
    properties: studioPropertiesOf(theme, colors),
  };
}
