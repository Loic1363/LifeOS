import { areaStrengthsOf, hatchPatternsOf } from "../color/derive";
import type { AreaName } from "../tokens/areas";
import { defaultScale } from "../tokens/scale";
import type { AreaColors, Theme, ThemeHatch } from "../tokens/theme";

const canvas = "#fcfbfc";
const nearBlack = "#141414";
const secondaryGray = "#4d4d4d";
const hoverGray = "#f0f0f0";
const dangerRed = "#b42318";
const positiveGreen = "#177245";
const neutralMarker = "#8a8a8a";
const raisedSurface = "#ffffff";
const bandSurface = "#fafafa";
const neutralCardTint = "#f5f5f5";

const illustration = {
  mist: "#eeeeee",
  tone: "#dcdcdc",
  shade: "#b8b8b8",
  dark: "#3a3a3a",
  ground: "#d0d0d0",
  detail: nearBlack,
} as const;

const areaColors: Readonly<Record<AreaName, AreaColors>> = {
  body: {
    accent: "#ef6818",
    edge: "#bd5015",
    tint: "#fdf6ed",
    tintLine: "#fbd9c5",
  },
  sleep: {
    accent: "#664af8",
    edge: "#5541ba",
    tint: "#f3f1ff",
    tintLine: "#d9d2fd",
  },
  activity: {
    accent: "#139c7e",
    edge: "#158273",
    tint: "#f1fdf9",
    tintLine: "#c4e6df",
  },
  heart: {
    accent: "#bf59c6",
    edge: "#9d37a4",
    tint: "#faf2fc",
    tintLine: "#efd6f1",
  },
  drinks: {
    accent: "#136cb2",
    edge: "#076dc3",
    tint: "#eef8fe",
    tintLine: "#c4daec",
  },
  social: {
    accent: "#f20575",
    edge: "#bf196a",
    tint: "#fdf0f7",
    tintLine: "#fcc1dd",
  },
  learning: {
    accent: "#b98600",
    edge: "#8a6200",
    tint: "#fdf8e6",
    tintLine: "#f0dfa6",
  },
  gym: {
    accent: "#6e9d0e",
    edge: "#4d6f06",
    tint: "#f6fbe9",
    tintLine: "#d9e8b4",
  },
};

const pixel = {
  paper: raisedSurface,
  ink: illustration.detail,
  dark: illustration.dark,
  shade: illustration.shade,
  tone: illustration.tone,
  mist: illustration.mist,
  ground: illustration.ground,
  body: areaColors.body.accent,
  sleep: areaColors.sleep.accent,
  activity: areaColors.activity.accent,
  social: areaColors.social.accent,
  learning: areaColors.learning.accent,
  gym: areaColors.gym.accent,
  drinks: areaColors.drinks.accent,
} as const;

const hatch: ThemeHatch = {
  ground: canvas,
  line: "#f5f4f5",
  trackLine: "#f0eff0",
};

const hatchPatterns = hatchPatternsOf(hatch);

const neutralTone: AreaColors = {
  accent: neutralMarker,
  edge: "#6b6b6b",
  tint: "#f5f5f5",
  tintLine: "#dedede",
};

const STRENGTH_SHARES = {
  second: 0.68,
  third: 0.44,
  fourth: 0.24,
} as const;

export const theme: Theme = {
  id: "default",
  label: "Default",
  scheme: "light",
  color: {
    surface: {
      sidebar: "#f7f7f7",
      topbar: "#fafafa",
      canvas,
      raised: raisedSurface,
      hover: hoverGray,
      band: bandSurface,
    },
    hairline: "#eeeeee",
    hairlineSoft: "#f4f4f4",
    borderControl: "#e5e5e5",
    text: {
      primary: nearBlack,
      secondary: secondaryGray,
      muted: "#5c5c5c",
      onPrimary: "#ffffff",
    },
    action: {
      primary: nearBlack,
      primaryHover: "#2b2b2b",
    },
    focusRing: nearBlack,
    feedback: {
      error: dangerRed,
    },
    illustration,
    marker: {
      neutral: neutralMarker,
    },
    headline: {
      positive: positiveGreen,
      negative: dangerRed,
      neutral: nearBlack,
    },
    calendar: {
      neutral: neutralTone,
      now: nearBlack,
      holiday: "#f2f2f2",
    },
    card: {
      neutral: {
        edge: "#6b6b6b",
        tint: neutralCardTint,
      },
    },
    scrim: "rgba(20, 20, 20, 0.32)",
    delta: {
      positive: { text: positiveGreen, surface: "#e8f6ee" },
      negative: { text: dangerRed, surface: "#fdecec" },
      neutral: { text: secondaryGray, surface: hoverGray },
    },
    status: {
      ok: { text: positiveGreen, surface: "#e8f6ee" },
      warning: { text: "#7a4b00", surface: "#fdf1d8" },
      problem: { text: dangerRed, surface: "#fdecec" },
      unknown: { text: secondaryGray, surface: hoverGray },
    },
    area: areaColors,
    strength: areaStrengthsOf(
      areaColors,
      neutralMarker,
      canvas,
      STRENGTH_SHARES,
    ),
    home: neutralTone,
    pixel,
    pixelFigure: pixel,
  },
  hatch,
  surface: {
    hatched: hatchPatterns.surface,
  },
  chart: {
    lineColor: "#8f8f8f",
    lineStrong: "#3a3a3a",
    lineWidth: "1.5px",
    bar: "#e2e2e2",
    barEmphasis: "#3a3a3a",
    stackStrongest: "#3a3a3a",
    stackStrong: "#7a7a7a",
    stackSoft: "#b8b8b8",
    stackSoftest: "#e2e2e2",
    markerColor: nearBlack,
    markerDash: "3 3",
    gridline: "#eeeeee",
    bandFill: "#f6f6f6",
    bandHatch: "#e2e2e2",
    progressHatch: hatchPatterns.track,
    referenceColor: "#a3a3a3",
    referenceDash: "2 4",
    projectionColor: "#3a3a3a",
    projectionDash: "6 4",
    seriesDashSecond: "8 5",
    seriesDashThird: "1 5",
    seriesDashFourth: "9 5 1 5",
    seriesDashFifth: "4 5",
    seriesDashSixth: "1 5 1 5 9 5",
    outsideCorridor: dangerRed,
    progressTrack: "#ececec",
    progressFill: nearBlack,
    progressOver: dangerRed,
    progressMuted: "#8f8f8f",
  },
  figure: {
    ink: illustration.detail,
    paper: raisedSurface,
    tone: illustration.tone,
    shade: illustration.shade,
    dark: illustration.dark,
    ground: illustration.ground,
    accent: areaColors.gym.accent,
    outline: "1.7px",
    outlineSimplified: "3.6px",
    hatch: "1.15px",
  },
  map: {
    ground: "#f5f4f5",
    water: "#e1e7ec",
    green: "#ebf0e8",
    road: "#e6e5e6",
    roadMajor: "#d3d2d3",
    label: "#5c5c5c",
    labelHalo: "#f5f4f5",
    track: areaColors.sleep.accent,
    trackCasing: raisedSurface,
    marker: nearBlack,
    markerEdge: raisedSurface,
  },
  shadow: {
    raised: "none",
    overlay: "none",
  },
  scale: defaultScale,
  variants: {
    cardSurface: "tinted",
    chartCurve: "smooth",
    figureRim: "none",
  },
};
