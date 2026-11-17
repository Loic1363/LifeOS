import { mixColors } from "../color/mix";
import { areaNames, type AreaName } from "../tokens/areas";
import type { AreaColors, Theme } from "../tokens/theme";

const canvas = "#fcfbfc";
const hatchLine = "#f5f4f5";
const trackHatchLine = "#f0eff0";
const nearBlack = "#141414";
const secondaryGray = "#4d4d4d";
const hoverGray = "#f0f0f0";
const dangerRed = "#b42318";
const positiveGreen = "#177245";
const neutralMarker = "#8a8a8a";
const raisedSurface = "#ffffff";
const neutralCardTint = "#f5f5f5";

export const TILE_TINT_SHARE = 0.62;

const tileTintOf = (tint: string): string =>
  mixColors(tint, raisedSurface, TILE_TINT_SHARE);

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

const tileTints = Object.fromEntries([
  ...areaNames.map((area) => [area, tileTintOf(areaColors[area].tint)]),
  ["neutral", tileTintOf(neutralCardTint)],
]) as Record<AreaName | "neutral", string>;

export const hatchColors = {
  ground: canvas,
  line: hatchLine,
  trackLine: trackHatchLine,
} as const;

const hatchOf = (line: string): string =>
  `repeating-linear-gradient(135deg, ${canvas} 0 7px, ${line} 7px 8px)`;

export const lightTheme: Theme = {
  name: "light",
  color: {
    surface: {
      sidebar: "#f7f7f7",
      topbar: "#fafafa",
      canvas,
      raised: raisedSurface,
      hover: hoverGray,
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
    illustration: {
      mist: "#eeeeee",
      tone: "#dcdcdc",
      shade: "#b8b8b8",
      dark: "#3a3a3a",
      ground: "#d0d0d0",
      detail: nearBlack,
    },
    marker: {
      neutral: neutralMarker,
    },
    headline: {
      positive: positiveGreen,
      negative: dangerRed,
      neutral: nearBlack,
    },
    calendar: {
      neutral: {
        accent: neutralMarker,
        edge: "#6b6b6b",
        tint: "#f5f5f5",
        tintLine: "#dedede",
      },
      now: nearBlack,
      holiday: "#f2f2f2",
    },
    card: {
      neutral: {
        edge: "#6b6b6b",
        tint: neutralCardTint,
      },
    },
    tile: tileTints,
    scrim: "rgba(20, 20, 20, 0.32)",
    delta: {
      positive: { text: positiveGreen, surface: "#e8f6ee" },
      negative: { text: dangerRed, surface: "#fdecec" },
      neutral: { text: secondaryGray, surface: hoverGray },
    },
    area: areaColors,
  },
  surface: {
    hatched: hatchOf(hatchLine),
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
    progressHatch: hatchOf(trackHatchLine),
    referenceColor: "#a3a3a3",
    referenceDash: "2 4",
    projectionColor: "#3a3a3a",
    projectionDash: "6 4",
    outsideCorridor: dangerRed,
    progressTrack: "#ececec",
    progressFill: nearBlack,
    progressOver: dangerRed,
    progressMuted: "#8f8f8f",
  },
};
