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
import type { TextStyle } from "../tokens/scale";

interface FourLevels {
  readonly one: string;
  readonly two: string;
  readonly three: string;
  readonly four: string;
}

export interface StudioTabsColors extends StudioColors {
  readonly ground: string;
  readonly closedTab: string;
  readonly matrix: StudioColors["matrix"] & {
    readonly number: Omit<FourLevels, "four">;
    readonly met: string;
    readonly energy: FourLevels;
  };
  readonly mini: {
    readonly unlit: string;
    readonly lit: string;
    readonly drink: string;
  };
}

export const studioTabsDarkColors: StudioTabsColors = {
  ...studioWideDarkColors,
  ground: "#111111",
  closedTab: "#151515",
  matrix: {
    ...studioWideDarkColors.matrix,
    number: { one: "#ffffff", two: "#1c0a06", three: "#1c0a06" },
    free: "#1d4561",
    met: "#2f78a8",
    stretch: "#46a8ea",
    amount: {
      one: "#2f6f9d",
      two: "#378fcd",
      three: "#62b3ee",
      four: "#aed9f8",
    },
    energy: {
      one: "#b04a33",
      two: "#e16044",
      three: "#ff8b71",
      four: "#ffc7ba",
    },
  },
  dot: { ...studioDarkColors.dot, empty: "#333333" },
  mini: { unlit: "#26262a", lit: "#6a6a6a", drink: "#c4563f" },
};

export const studioTabsLightColors: StudioTabsColors = {
  ...studioWideLightColors,
  ground: "#f7f7f7",
  closedTab: "#eeeeee",
  matrix: {
    ...studioWideLightColors.matrix,
    number: { one: "#1c0a06", two: "#ffffff", three: "#ffffff" },
    free: "#4a90c4",
    met: "#2a75b0",
    stretch: "#0f5a91",
    amount: {
      one: "#4596d0",
      two: "#2b75ab",
      three: "#20587f",
      four: "#163c57",
    },
    energy: {
      one: "#d7745e",
      two: "#bf4a30",
      three: "#903824",
      four: "#622619",
    },
  },
  dot: { ...studioLightColors.dot, empty: "#e0e0e0" },
  mini: { unlit: "#dcdcdc", lit: "#808080", drink: "#cc5a43" },
};

const sans = { family: "sans" } as const;

export const studioTabsTextStyles = {
  ...studioTextStyles,
  pageTitle: { ...sans, sizePx: 32, lineHeightPx: 36, weight: 600 },
  counter: { ...sans, sizePx: 72, lineHeightPx: 72, weight: 600 },
  counterPhone: { ...sans, sizePx: 64, lineHeightPx: 64, weight: 600 },
  counterUnit: { ...sans, sizePx: 24, lineHeightPx: 30, weight: 500 },
  figure: { ...sans, sizePx: 34, lineHeightPx: 38, weight: 600 },
  figureUnit: { ...sans, sizePx: 15, lineHeightPx: 20, weight: 400 },
  tabValue: { ...sans, sizePx: 26, lineHeightPx: 32, weight: 600 },
  tabValuePhone: { ...sans, sizePx: 15, lineHeightPx: 20, weight: 600 },
  amount: { ...sans, sizePx: 17, lineHeightPx: 22, weight: 600 },
  squareNumber: { ...sans, sizePx: 14, lineHeightPx: 16, weight: 600 },
  squareNumberSmall: { ...sans, sizePx: 11, lineHeightPx: 14, weight: 600 },
} as const satisfies Record<string, TextStyle>;

export const studioTabsSizesPx = {
  ...studioSizesPx,
  matrixCellNumbered: 18,
  matrixGapNumbered: 3,
  matrixCellPhone: 17,
  matrixGapPhone: 3,
  matrixPitch: 40,
  matrixNumber: 26,
  dotPitch: 25,
  dots: 175,
  dotSlot: 30,
  dotWeek: 44,
  squareWeek: 30,
  squareGapLeast: 1,
  barSquare: 28,
  barSquareLarge: 40,
  barSquareSmall: 20,
  tabs: 88,
  tabFoot: 8,
  mini: 7,
  miniGap: 3,
  chip: 26,
} as const;

export const studioTabsRadiiPx = {
  ...studioRadiiPx,
  panel: 20,
  chip: 8,
  mini: 2,
} as const;

export const studioTabsMatrixWeeks = { most: 34, least: 12 } as const;

export const studioTabsBoardShares = {
  first: 21,
  middle: 38,
  last: 15,
} as const;

const fraction = (share: number): string => `minmax(0, ${String(share)}fr)`;

export const studioTabsLayout = {
  boardColumns: [
    studioTabsBoardShares.first,
    studioTabsBoardShares.middle,
    studioTabsBoardShares.last,
  ]
    .map(fraction)
    .join(" "),
} as const;
