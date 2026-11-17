import type { AreaName } from "./areas";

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
  readonly tile: Readonly<Record<AreaName | "neutral", string>>;
  readonly scrim: string;
  readonly delta: {
    readonly positive: DeltaColors;
    readonly negative: DeltaColors;
    readonly neutral: DeltaColors;
  };
  readonly area: Readonly<Record<AreaName, AreaColors>>;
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
  readonly progressTrack: string;
  readonly progressFill: string;
  readonly progressOver: string;
  readonly progressMuted: string;
}

export interface Theme {
  readonly name: string;
  readonly color: ThemeColors;
  readonly surface: {
    readonly hatched: string;
  };
  readonly chart: ThemeChart;
}
