import { hatchPatternsOf } from "../../src/style/color/derive";
import { mixColors } from "../../src/style/color/mix";
import { areaNames, type AreaName } from "../../src/style/tokens/areas";
import { defaultScale } from "../../src/style/tokens/scale";
import type {
  AreaColors,
  Theme,
  ThemeHatch,
} from "../../src/style/tokens/theme";

const paper = "#fffdf5";
const sheet = "#ffffff";
const ink = "#101820";
const accents: Readonly<Record<AreaName, string>> = {
  body: "#a23e00",
  sleep: "#3b2bb5",
  activity: "#00694f",
  heart: "#8a1f94",
  drinks: "#004e8c",
  social: "#b0004f",
  learning: "#7a5600",
  gym: "#476b00",
};

const areaColors = Object.fromEntries(
  areaNames.map((area) => [
    area,
    {
      accent: accents[area],
      edge: mixColors(accents[area], ink, 0.8),
      tint: mixColors(accents[area], sheet, 0.08),
      tintLine: mixColors(accents[area], sheet, 0.3),
    },
  ]),
) as Record<AreaName, AreaColors>;

const hatch: ThemeHatch = {
  ground: paper,
  line: "#efe9d6",
  trackLine: "#e2dac0",
};

const hatchPatterns = hatchPatternsOf(hatch);

export const theme: Theme = {
  id: "test-contrast",
  label: "Test Contrast",
  scheme: "light",
  color: {
    surface: {
      sidebar: "#f3eedc",
      topbar: "#f8f4e6",
      canvas: paper,
      raised: sheet,
      hover: "#ece6d2",
      band: "#f8f4e6",
    },
    hairline: "#d8d0b8",
    hairlineSoft: "#e8e2cf",
    borderControl: "#b9b096",
    text: {
      primary: ink,
      secondary: "#2f3a44",
      muted: "#47525c",
      onPrimary: "#ffffff",
    },
    action: { primary: ink, primaryHover: "#26323d" },
    focusRing: "#004e8c",
    feedback: { error: "#9b1c12" },
    illustration: {
      mist: "#ece6d2",
      tone: "#d6cdb2",
      shade: "#a59c80",
      dark: "#3d4650",
      ground: "#c2b99c",
      detail: ink,
    },
    marker: { neutral: "#6f6a5c" },
    headline: { positive: "#0f5a36", negative: "#9b1c12", neutral: ink },
    calendar: {
      neutral: {
        accent: "#6f6a5c",
        edge: "#4e4a40",
        tint: "#f0ebda",
        tintLine: "#d0c8ae",
      },
      now: ink,
      holiday: "#ededed",
    },
    card: { neutral: { edge: "#4e4a40", tint: "#f0ebda" } },
    scrim: "rgba(16, 24, 32, 0.5)",
    delta: {
      positive: { text: "#0f5a36", surface: "#dcefe3" },
      negative: { text: "#9b1c12", surface: "#f8dedb" },
      neutral: { text: "#2f3a44", surface: "#ece6d2" },
    },
    status: {
      ok: { text: "#0f5a36", surface: "#dcefe3" },
      warning: { text: "#6b4300", surface: "#f6ead0" },
      problem: { text: "#9b1c12", surface: "#f8dedb" },
      unknown: { text: "#2f3a44", surface: "#ece6d2" },
    },
    area: areaColors,
    home: {
      accent: "#6f6a5c",
      edge: "#4e4a40",
      tint: "#f0ebda",
      tintLine: "#d0c8ae",
    },
    pixel: {
      paper: sheet,
      ink,
      dark: "#3d4650",
      shade: "#a59c80",
      tone: "#d6cdb2",
      mist: "#ece6d2",
      ground: "#c2b99c",
      body: accents.body,
      sleep: accents.sleep,
      activity: accents.activity,
      social: accents.social,
      learning: accents.learning,
      gym: accents.gym,
      drinks: accents.drinks,
    },
    pixelFigure: {
      paper: sheet,
      ink,
      dark: "#3d4650",
      shade: "#a59c80",
      tone: "#d6cdb2",
      mist: "#ece6d2",
      ground: "#c2b99c",
      body: accents.body,
      sleep: accents.sleep,
      activity: accents.activity,
      social: accents.social,
      learning: accents.learning,
      gym: accents.gym,
      drinks: accents.drinks,
    },
  },
  hatch,
  surface: { hatched: hatchPatterns.surface },
  chart: {
    lineColor: "#6f6a5c",
    lineStrong: ink,
    lineWidth: "2px",
    bar: "#8a8470",
    barEmphasis: ink,
    stackStrongest: ink,
    stackStrong: "#47525c",
    stackSoft: "#6f6a5c",
    stackSoftest: "#8a8470",
    markerColor: ink,
    markerDash: "3 3",
    gridline: "#d8d0b8",
    bandFill: "#f3eedc",
    bandHatch: "#c2b99c",
    progressHatch: hatchPatterns.track,
    referenceColor: "#6f6a5c",
    referenceDash: "2 4",
    projectionColor: ink,
    projectionDash: "6 4",
    outsideCorridor: "#9b1c12",
    progressTrack: "#e2dac0",
    progressFill: ink,
    progressOver: "#9b1c12",
    progressMuted: "#6f6a5c",
  },
  figure: {
    ink,
    paper: sheet,
    tone: "#d6cdb2",
    shade: "#a59c80",
    dark: "#3d4650",
    ground: "#c2b99c",
    accent: accents.gym,
    outline: "2.2px",
    outlineSimplified: "4px",
    hatch: "1.4px",
  },
  map: {
    ground: paper,
    water: "#d5e3ec",
    green: "#e4ecd6",
    road: "#e2dac0",
    roadMajor: "#c2b99c",
    label: "#3d4650",
    labelHalo: paper,
    track: accents.sleep,
    trackCasing: sheet,
    marker: ink,
    markerEdge: sheet,
  },
  shadow: {
    raised: "0 1px 0 #d8d0b8",
    overlay: "0 8px 24px rgba(16, 24, 32, 0.18)",
  },
  scale: {
    ...defaultScale,
    radiiPx: { ...defaultScale.radiiPx, lg: 2, sheet: 4 },
    sizesPx: { ...defaultScale.sizesPx, figureSm: 104 },
    chartMetricsPx: { ...defaultScale.chartMetricsPx, barMax: 12 },
    breakpointsPx: { ...defaultScale.breakpointsPx, narrow: 900 },
    spriteMilliseconds: { idleFrame: 250, walkFrame: [90, 60, 40] },
  },
  variants: {
    cardSurface: "plain",
    chartCurve: "straight",
    figureRim: "rim",
  },
};
