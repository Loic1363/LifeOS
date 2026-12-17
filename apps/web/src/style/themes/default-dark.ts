import { areaStrengthsOf, hatchPatternsOf } from "../color/derive";
import { mixColors } from "../color/mix";
import { areaNames, type AreaName } from "../tokens/areas";
import { defaultScale } from "../tokens/scale";
import type { AreaColors, Theme, ThemeHatch } from "../tokens/theme";

const sidebar = "#111111";
const canvas = "#161616";
const sheet = "#1e1e1e";
const hoverGray = "#2a2a2a";
const ink = "#f2f2f2";
const secondaryGray = "#c8c8c8";
const mutedGray = "#a8a8a8";
const darkInk = "#141414";
const white = "#ffffff";
const softRed = "#ff8b7b";
const softGreen = "#5ad097";
const neutralMarker = "#9c9c9c";
const neutralEdge = "#c4c4c4";
const neutralCardTint = "#2a2a2a";
const quietMark = "#6e6e6e";
const middleMark = "#8a8a8a";
const strongMark = "#d0d0d0";

const TINT_SHARE = 0.14;
const TINT_LINE_SHARE = 0.34;
const EDGE_SHARE = 0.7;
const BAND_SHARE = 0.5;

const accents: Readonly<Record<AreaName, string>> = {
  body: "#d86e41",
  sleep: "#6c7eff",
  activity: "#27b393",
  heart: "#ec74f0",
  drinks: "#1c91d8",
  social: "#ff5a9c",
  learning: "#dea416",
  gym: "#82ba1e",
};

const areaColors = Object.fromEntries(
  areaNames.map((area) => [
    area,
    {
      accent: accents[area],
      edge: mixColors(accents[area], white, EDGE_SHARE),
      tint: mixColors(accents[area], sheet, TINT_SHARE),
      tintLine: mixColors(accents[area], sheet, TINT_LINE_SHARE),
    },
  ]),
) as Record<AreaName, AreaColors>;

const illustration = {
  mist: "#2a2a2a",
  tone: "#3d3d3d",
  shade: "#6a6a6a",
  dark: secondaryGray,
  ground: "#4a4a4a",
  detail: ink,
} as const;

const lightFigure = {
  paper: white,
  ink: darkInk,
  dark: "#3a3a3a",
  shade: "#b8b8b8",
  tone: "#dcdcdc",
  mist: "#eeeeee",
  ground: "#d0d0d0",
  body: "#ef6818",
  sleep: "#664af8",
  activity: "#139c7e",
  social: "#f20575",
  learning: "#b98600",
  gym: "#6e9d0e",
  drinks: "#136cb2",
} as const;

const hatch: ThemeHatch = {
  ground: canvas,
  line: "#212121",
  trackLine: "#2b2b2b",
};

const hatchPatterns = hatchPatternsOf(hatch);

const neutralTone: AreaColors = {
  accent: neutralMarker,
  edge: neutralEdge,
  tint: neutralCardTint,
  tintLine: "#444444",
};

const STRENGTH_SHARES = {
  second: 0.7,
  third: 0.47,
  fourth: 0.28,
} as const;

export const theme: Theme = {
  id: "default-dark",
  label: "Default Dark",
  scheme: "dark",
  color: {
    surface: {
      sidebar,
      topbar: "#141414",
      canvas,
      raised: sheet,
      hover: hoverGray,
      band: mixColors(canvas, sheet, BAND_SHARE),
    },
    hairline: "#2c2c2c",
    hairlineSoft: "#252525",
    borderControl: "#3a3a3a",
    text: {
      primary: ink,
      secondary: secondaryGray,
      muted: mutedGray,
      onPrimary: darkInk,
    },
    action: {
      primary: ink,
      primaryHover: "#d9d9d9",
    },
    focusRing: ink,
    feedback: {
      error: softRed,
    },
    illustration,
    marker: {
      neutral: neutralMarker,
    },
    headline: {
      positive: softGreen,
      negative: softRed,
      neutral: ink,
    },
    calendar: {
      neutral: neutralTone,
      now: ink,
      holiday: "#232323",
    },
    card: {
      neutral: {
        edge: neutralEdge,
        tint: neutralCardTint,
      },
    },
    scrim: "rgba(0, 0, 0, 0.6)",
    delta: {
      positive: { text: softGreen, surface: "#17301f" },
      negative: { text: softRed, surface: "#3a1d1a" },
      neutral: { text: secondaryGray, surface: hoverGray },
    },
    status: {
      ok: { text: softGreen, surface: "#17301f" },
      warning: { text: "#f2c063", surface: "#3a2e14" },
      problem: { text: softRed, surface: "#3a1d1a" },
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
    pixel: {
      paper: sheet,
      ink: illustration.detail,
      dark: illustration.dark,
      shade: illustration.shade,
      tone: illustration.tone,
      mist: illustration.mist,
      ground: illustration.ground,
      body: accents.body,
      sleep: accents.sleep,
      activity: accents.activity,
      social: accents.social,
      learning: accents.learning,
      gym: accents.gym,
      drinks: accents.drinks,
    },
    pixelFigure: lightFigure,
  },
  hatch,
  surface: {
    hatched: hatchPatterns.surface,
  },
  chart: {
    lineColor: middleMark,
    lineStrong: strongMark,
    lineWidth: "1.5px",
    bar: quietMark,
    barEmphasis: ink,
    stackStrongest: ink,
    stackStrong: "#b4b4b4",
    stackSoft: middleMark,
    stackSoftest: quietMark,
    markerColor: ink,
    markerDash: "3 3",
    gridline: "#2c2c2c",
    bandFill: "#262626",
    bandHatch: "#3a3a3a",
    progressHatch: hatchPatterns.track,
    referenceColor: "#8f8f8f",
    referenceDash: "2 4",
    projectionColor: strongMark,
    projectionDash: "6 4",
    seriesDashSecond: "8 5",
    seriesDashThird: "1 5",
    seriesDashFourth: "9 5 1 5",
    seriesDashFifth: "4 5",
    seriesDashSixth: "1 5 1 5 9 5",
    outsideCorridor: softRed,
    progressTrack: "#343434",
    progressFill: ink,
    progressOver: softRed,
    progressMuted: middleMark,
  },
  figure: {
    ink: illustration.detail,
    paper: sheet,
    tone: illustration.tone,
    shade: illustration.shade,
    dark: illustration.dark,
    ground: illustration.ground,
    accent: accents.gym,
    outline: "1.7px",
    outlineSimplified: "3.6px",
    hatch: "1.15px",
  },
  map: {
    ground: "#1c1c1d",
    water: "#13181d",
    green: "#1b211c",
    road: "#2b2b2c",
    roadMajor: "#414143",
    label: mutedGray,
    labelHalo: "#1c1c1d",
    track: accents.sleep,
    trackCasing: canvas,
    marker: ink,
    markerEdge: canvas,
  },
  shadow: {
    raised: "none",
    overlay: "none",
  },
  scale: defaultScale,
  variants: {
    cardSurface: "tinted",
    chartCurve: "smooth",
    figureRim: "rim",
  },
};
