import type { CubicBezierPoints, TextStyle } from "../tokens/scale";
import type { ThemeMap, ThemeScheme } from "../tokens/theme";

export interface StudioTodayColors {
  readonly track: string;
  readonly weekBar: string;
  readonly weekBarToday: string;
  readonly sparkline: string;
  readonly check: string;
  readonly onCheck: string;
  readonly checkEdge: string;
  readonly lineHover: string;
  readonly place: string;
  readonly placeEdge: string;
  readonly home: string;
  readonly homeHalo: string;
  readonly route: string;
  readonly placeLabel: string;
  readonly map: ThemeMap;
}

export const studioTodayDarkColors: StudioTodayColors = {
  track: "#2a2a2a",
  weekBar: "#727272",
  weekBarToday: "#f2f2f2",
  sparkline: "#9a9a9a",
  check: "#f2f2f2",
  onCheck: "#141414",
  checkEdge: "#8a8a8a",
  lineHover: "#1e1e1e",
  place: "#1c1c1c",
  placeEdge: "#f2f2f2",
  home: "#f2f2f2",
  homeHalo: "#f2f2f2",
  route: "#d6d6d6",
  placeLabel: "#c8c8c8",
  map: {
    ground: "#1c1c1c",
    water: "#151515",
    green: "#202020",
    road: "#2a2a2a",
    roadMajor: "#3c3c3c",
    label: "#a8a8a8",
    labelHalo: "#1c1c1c",
    track: "#d6d6d6",
    trackCasing: "#1c1c1c",
    marker: "#f2f2f2",
    markerEdge: "#1c1c1c",
  },
};

export const studioTodayLightColors: StudioTodayColors = {
  track: "#eeeeee",
  weekBar: "#8a8a8a",
  weekBarToday: "#1d1d1d",
  sparkline: "#7a7a7a",
  check: "#1d1d1d",
  onCheck: "#ffffff",
  checkEdge: "#8a8a8a",
  lineHover: "#f3f3f3",
  place: "#f2f2f2",
  placeEdge: "#1d1d1d",
  home: "#1d1d1d",
  homeHalo: "#1d1d1d",
  route: "#7f7f7f",
  placeLabel: "#3d3d3d",
  map: {
    ground: "#f2f2f2",
    water: "#e4e4e4",
    green: "#ebebeb",
    road: "#e2e2e2",
    roadMajor: "#d0d0d0",
    label: "#5c5c5c",
    labelHalo: "#f2f2f2",
    track: "#7f7f7f",
    trackCasing: "#f2f2f2",
    marker: "#1d1d1d",
    markerEdge: "#f2f2f2",
  },
};

export function studioTodayColorsOf(scheme: ThemeScheme): StudioTodayColors {
  return scheme === "dark" ? studioTodayDarkColors : studioTodayLightColors;
}

const sans = { family: "sans" } as const;

export const studioTodayTextStyles = {
  greeting: { ...sans, sizePx: 24, lineHeightPx: 30, weight: 600 },
  greetingSentence: { ...sans, sizePx: 14, lineHeightPx: 20, weight: 400 },
  heading: { ...sans, sizePx: 15, lineHeightPx: 20, weight: 600 },
  label: { ...sans, sizePx: 12, lineHeightPx: 16, weight: 400 },
  group: { ...sans, sizePx: 11, lineHeightPx: 14, weight: 500 },
  line: { ...sans, sizePx: 14, lineHeightPx: 20, weight: 400 },
  lineMuted: { ...sans, sizePx: 12, lineHeightPx: 16, weight: 400 },
  figure: { ...sans, sizePx: 22, lineHeightPx: 26, weight: 600 },
  figureUnit: { ...sans, sizePx: 12, lineHeightPx: 16, weight: 500 },
  pillarName: { ...sans, sizePx: 15, lineHeightPx: 20, weight: 600 },
  pillarShare: { ...sans, sizePx: 20, lineHeightPx: 24, weight: 600 },
  scoreLine: { ...sans, sizePx: 13, lineHeightPx: 18, weight: 400 },
  placeLabel: { ...sans, sizePx: 12, lineHeightPx: 16, weight: 500 },
} as const satisfies Record<string, TextStyle>;

export const studioTodaySizesPx = {
  icon: 40,
  iconStroke: 2,
  sectionGap: 20,
  columnGap: 48,
  stripGap: 18,
  stripTop: 16,
  stripCellLeast: 112,
  targetLine: 3,
  ringsLeast: 180,
  ringsMost: 380,
  ringStrokeLeast: 10,
  ringStrokeMost: 18,
  ringGap: 7,
  pillarRowsWidth: 260,
  pillarRowGap: 18,
  pillarDot: 8,
  roadMap: 240,
  roadMapLeast: 170,
  roadFigureGap: 24,
  weekBars: 180,
  weekBarsHeight: 44,
  weekBar: 14,
  weekBarLeast: 2,
  weekBarLabels: 14,
  markerRadius: 5,
  homeRadius: 7,
  markerEdge: 2,
  homeBreath: 9,
  routeWidth: 3,
  labelOffset: 12,
  labelHalo: 3,
  check: 18,
  checkRadius: 6,
  line: 36,
  listLeast: 150,
  sparklineWidth: 64,
  sparklineHeight: 22,
  sparklineStroke: 1.6,
  confettiWidth: 7,
  confettiHeight: 10,
  confettiNearest: 70,
  confettiFarthest: 190,
  confettiLift: 50,
  sectionRise: 12,
  frameLeast: 640,
} as const;

export const studioTodayShares = {
  ringStroke: 0.1,
  scoreFigure: 0.21,
  centreLine: 0.5,
  homeHaloOpacity: 0.35,
  timerRise: 0.6,
  roadMapOfScreen: 0.28,
} as const;

export const studioTodayCounts = {
  confetti: 36,
  sparklineDays: 14,
} as const;

export const studioTodayMotionMs = {
  section: 700,
  sectionStep: 80,
  ringFill: 1500,
  ringStep: 120,
  ringDelay: 300,
  countUp: 1400,
  routeDraw: 2000,
  routeDelay: 500,
  barGrow: 800,
  barStep: 50,
  barDelay: 400,
  lineGrow: 1000,
  lineStep: 40,
  timerSlide: 450,
  breathe: 2200,
  tick: 380,
  lineSlide: 600,
  confettiLeast: 900,
  confettiMore: 500,
  sparkline: 300,
  hover: 200,
} as const;

const SETTLING: CubicBezierPoints = [0.2, 0.8, 0.2, 1];

export const studioTodayEasings = {
  settle: SETTLING,
  breathe: [0.42, 0, 0.58, 1],
  fade: [0.4, 0, 0.2, 1],
} as const satisfies Readonly<Record<string, CubicBezierPoints>>;
