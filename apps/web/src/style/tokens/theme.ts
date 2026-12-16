import type { AreaName } from "./areas";
import type { PixelColorName } from "./pixel";
import type { ThemeScale } from "./scale";

export interface AreaColors {
  readonly accent: string;
  readonly edge: string;
  readonly tint: string;
  readonly tintLine: string;
}

export interface HeadlineColors {
  readonly positive: string;
  readonly negative: string;
  readonly neutral: string;
}

export interface CardColors {
  readonly edge: string;
  readonly tint: string;
}

export interface DeltaColors {
  readonly text: string;
  readonly surface: string;
}

export interface ThemeColors {
  readonly surface: {
    readonly sidebar: string;
    readonly topbar: string;
    readonly canvas: string;
    readonly raised: string;
    readonly hover: string;
    readonly band: string;
  };
  readonly hairline: string;
  readonly hairlineSoft: string;
  readonly borderControl: string;
  readonly text: {
    readonly primary: string;
    readonly secondary: string;
    readonly muted: string;
    readonly onPrimary: string;
  };
  readonly action: {
    readonly primary: string;
    readonly primaryHover: string;
  };
  readonly focusRing: string;
  readonly feedback: {
    readonly error: string;
  };
  readonly illustration: {
    readonly mist: string;
    readonly tone: string;
    readonly shade: string;
    readonly dark: string;
    readonly ground: string;
    readonly detail: string;
  };
  readonly marker: {
    readonly neutral: string;
  };
  readonly headline: HeadlineColors;
  readonly calendar: {
    readonly neutral: AreaColors;
    readonly now: string;
    readonly holiday: string;
  };
  readonly card: {
    readonly neutral: CardColors;
  };
  readonly scrim: string;
  readonly delta: {
    readonly positive: DeltaColors;
    readonly negative: DeltaColors;
    readonly neutral: DeltaColors;
  };
  readonly status: {
    readonly ok: DeltaColors;
    readonly warning: DeltaColors;
    readonly problem: DeltaColors;
    readonly unknown: DeltaColors;
  };
  readonly area: Readonly<Record<AreaName, AreaColors>>;
  readonly strength: Readonly<Record<AreaName | "neutral", AreaStrengths>>;
  readonly home: AreaColors;
  readonly pixel: Readonly<Record<PixelColorName, string>>;
  readonly pixelFigure: Readonly<Record<PixelColorName, string>>;
}

export interface AreaStrengths {
  readonly second: string;
  readonly third: string;
  readonly fourth: string;
}

export interface ThemeHatch {
  readonly ground: string;
  readonly line: string;
  readonly trackLine: string;
}

export interface ThemeFigure {
  readonly ink: string;
  readonly paper: string;
  readonly tone: string;
  readonly shade: string;
  readonly dark: string;
  readonly ground: string;
  readonly accent: string;
  readonly outline: string;
  readonly outlineSimplified: string;
  readonly hatch: string;
}

export interface ThemeMap {
  readonly ground: string;
  readonly water: string;
  readonly green: string;
  readonly road: string;
  readonly roadMajor: string;
  readonly label: string;
  readonly labelHalo: string;
  readonly track: string;
  readonly trackCasing: string;
  readonly marker: string;
  readonly markerEdge: string;
}

export interface ThemeShadows {
  readonly raised: string;
  readonly overlay: string;
}

export const THEME_SCHEMES = ["light", "dark"] as const;

export type ThemeScheme = (typeof THEME_SCHEMES)[number];

export const CARD_SURFACES = ["tinted", "plain"] as const;

export type CardSurfaceVariant = (typeof CARD_SURFACES)[number];

export const CHART_CURVES = ["smooth", "straight"] as const;

export type ChartCurveVariant = (typeof CHART_CURVES)[number];

export const FIGURE_RIMS = ["none", "rim"] as const;

export type FigureRimVariant = (typeof FIGURE_RIMS)[number];

export interface ThemeVariants {
  readonly cardSurface: CardSurfaceVariant;
  readonly chartCurve: ChartCurveVariant;
  readonly figureRim: FigureRimVariant;
}

export interface ThemeChart {
  readonly lineColor: string;
  readonly lineStrong: string;
  readonly lineWidth: string;
  readonly bar: string;
  readonly barEmphasis: string;
  readonly stackStrongest: string;
  readonly stackStrong: string;
  readonly stackSoft: string;
  readonly stackSoftest: string;
  readonly markerColor: string;
  readonly markerDash: string;
  readonly gridline: string;
  readonly bandFill: string;
  readonly bandHatch: string;
  readonly progressHatch: string;
  readonly referenceColor: string;
  readonly referenceDash: string;
  readonly projectionColor: string;
  readonly projectionDash: string;
  readonly outsideCorridor: string;
  readonly seriesDashSecond: string;
  readonly seriesDashThird: string;
  readonly seriesDashFourth: string;
  readonly seriesDashFifth: string;
  readonly seriesDashSixth: string;
  readonly progressTrack: string;
  readonly progressFill: string;
  readonly progressOver: string;
  readonly progressMuted: string;
}

export interface Theme {
  readonly id: string;
  readonly label: string;
  readonly scheme: ThemeScheme;
  readonly color: ThemeColors;
  readonly hatch: ThemeHatch;
  readonly surface: {
    readonly hatched: string;
  };
  readonly chart: ThemeChart;
  readonly figure: ThemeFigure;
  readonly map: ThemeMap;
  readonly shadow: ThemeShadows;
  readonly scale: ThemeScale;
  readonly variants: ThemeVariants;
}
