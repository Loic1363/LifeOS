import type { TextStyle } from "../tokens/scale";

export interface StudioPair {
  readonly text: string;
  readonly surface: string;
}

export interface StudioColors {
  readonly window: string;
  readonly raised: string;
  readonly control: string;
  readonly edge: string;
  readonly line: string;
  readonly text: string;
  readonly secondary: string;
  readonly coral: string;
  readonly onCoral: string;
  readonly coralText: string;
  readonly coralMark: string;
  readonly coralMarkLow: string;
  readonly green: string;
  readonly alert: string;
  readonly worse: string;
  readonly worsePill: StudioPair;
  readonly current: StudioPair & { readonly count: string };
  readonly pill: {
    readonly coral: StudioPair;
    readonly green: StudioPair;
    readonly neutral: StudioPair;
  };
  readonly track: string;
  readonly trackLow: string;
  readonly trackHigh: string;
  readonly column: string;
  readonly thin: string;
  readonly stage: {
    readonly deep: string;
    readonly rem: string;
    readonly light: string;
    readonly awake: string;
  };
  readonly matrix: {
    readonly drinks: {
      readonly one: string;
      readonly two: string;
      readonly three: string;
    };
    readonly drank: string;
    readonly free: string;
    readonly stretch: string;
    readonly amount: {
      readonly one: string;
      readonly two: string;
      readonly three: string;
      readonly four: string;
    };
    readonly zero: string;
    readonly missing: string;
  };
  readonly dot: {
    readonly empty: string;
    readonly drink: string;
    readonly over: string;
  };
}

export const studioDarkColors: StudioColors = {
  window: "#1d1d21",
  raised: "#26262b",
  control: "#2a2a2f",
  edge: "#34343a",
  line: "#2e2e34",
  text: "#f5f5f7",
  secondary: "#a6a6ae",
  coral: "#e2674f",
  onCoral: "#1c0a06",
  coralText: "#ff8a73",
  coralMark: "#ff8a73",
  coralMarkLow: "#b64a35",
  green: "#5ad097",
  alert: "#ff8b7b",
  worse: "#ff8a73",
  worsePill: { text: "#ffa08c", surface: "#57291f" },
  current: { text: "#ffffff", surface: "#4a2620", count: "#ffc2b5" },
  pill: {
    coral: { text: "#ffa08c", surface: "#57291f" },
    green: { text: "#7fe0b1", surface: "#1f3d30" },
    neutral: { text: "#e4e4e8", surface: "#38383f" },
  },
  track: "#34343b",
  trackLow: "#1f1f24",
  trackHigh: "#34343b",
  column: "#8e8e99",
  thin: "#7c7c87",
  stage: {
    deep: "#ff8a73",
    rem: "#c46a57",
    light: "#a3a3ae",
    awake: "#73737e",
  },
  matrix: {
    drinks: { one: "#b64a35", two: "#e2674f", three: "#ff9d88" },
    drank: "#e2674f",
    free: "#287c69",
    stretch: "#5ad097",
    amount: {
      one: "#50708a",
      two: "#6c90af",
      three: "#93b7d6",
      four: "#c6def4",
    },
    zero: "#36363d",
    missing: "#5e5e68",
  },
  dot: { empty: "#36363d", drink: "#c4563f", over: "#ff9d88" },
};

export const studioLightColors: StudioColors = {
  window: "#ffffff",
  raised: "#f5f5f7",
  control: "#f5f5f7",
  edge: "#d8d8de",
  line: "#e6e6eb",
  text: "#1d1d1f",
  secondary: "#5a5a63",
  coral: "#e2674f",
  onCoral: "#1c0a06",
  coralText: "#b23a22",
  coralMark: "#d4553c",
  coralMarkLow: "#b23a22",
  green: "#177245",
  alert: "#b42318",
  worse: "#b23a22",
  worsePill: { text: "#8f2d19", surface: "#fbe0da" },
  current: { text: "#1d1d1f", surface: "#f9d9d2", count: "#8f2d19" },
  pill: {
    coral: { text: "#8f2d19", surface: "#fbe0da" },
    green: { text: "#11603a", surface: "#dcf3e6" },
    neutral: { text: "#2f2f35", surface: "#e6e6eb" },
  },
  track: "#e4e4ea",
  trackLow: "#e4e4ea",
  trackHigh: "#f1f1f4",
  column: "#7c7c87",
  thin: "#85858f",
  stage: {
    deep: "#c2452d",
    rem: "#d96f59",
    light: "#63636d",
    awake: "#8b8b95",
  },
  matrix: {
    drinks: { one: "#dd6b55", two: "#b93d26", three: "#7a2312" },
    drank: "#dd6b55",
    free: "#339a83",
    stretch: "#11603a",
    amount: {
      one: "#7996af",
      two: "#517695",
      three: "#2f5677",
      four: "#12334c",
    },
    zero: "#e0e0e6",
    missing: "#a0a0aa",
  },
  dot: { empty: "#e0e0e6", drink: "#dd6b55", over: "#b93d26" },
};

export const studioWideDarkColors: StudioColors = {
  ...studioDarkColors,
  window: "#191919",
  raised: "#222222",
  control: "#222222",
  edge: "#333333",
  line: "#2c2c2c",
  pill: {
    ...studioDarkColors.pill,
    neutral: { text: "#e6e6e6", surface: "#363636" },
  },
  track: "#222222",
  trackLow: "#222222",
  trackHigh: "#222222",
  matrix: { ...studioDarkColors.matrix, zero: "#333333", missing: "#5a5a5a" },
  dot: { ...studioDarkColors.dot, empty: "#333333" },
};

export const studioWideLightColors: StudioColors = {
  ...studioLightColors,
  raised: "#f5f5f5",
  control: "#f5f5f5",
  edge: "#d9d9d9",
  line: "#e5e5e5",
  pill: {
    ...studioLightColors.pill,
    neutral: { text: "#2f2f2f", surface: "#e6e6e6" },
  },
  track: "#f5f5f5",
  trackLow: "#f5f5f5",
  trackHigh: "#f5f5f5",
  matrix: { ...studioLightColors.matrix, zero: "#e0e0e0", missing: "#a0a0a0" },
  dot: { ...studioLightColors.dot, empty: "#e0e0e0" },
};

const sans = { family: "sans" } as const;

export const studioTextStyles = {
  title: { ...sans, sizePx: 26, lineHeightPx: 32, weight: 600 },
  titlePhone: { ...sans, sizePx: 28, lineHeightPx: 34, weight: 600 },
  date: { ...sans, sizePx: 14, lineHeightPx: 20, weight: 400 },
  sentence: { ...sans, sizePx: 18, lineHeightPx: 30, weight: 500 },
  sentencePhone: { ...sans, sizePx: 16, lineHeightPx: 30, weight: 500 },
  pill: { ...sans, sizePx: 15, lineHeightPx: 20, weight: 500 },
  section: { ...sans, sizePx: 16, lineHeightPx: 22, weight: 600 },
  dayNumber: { ...sans, sizePx: 18, lineHeightPx: 22, weight: 600 },
  ring: { ...sans, sizePx: 22, lineHeightPx: 26, weight: 600 },
  ringLarge: { ...sans, sizePx: 30, lineHeightPx: 36, weight: 600 },
  body: { ...sans, sizePx: 14, lineHeightPx: 20, weight: 400 },
  bodyStrong: { ...sans, sizePx: 14, lineHeightPx: 20, weight: 500 },
  value: { ...sans, sizePx: 14, lineHeightPx: 20, weight: 600 },
  note: { ...sans, sizePx: 13, lineHeightPx: 18, weight: 400 },
  label: { ...sans, sizePx: 12, lineHeightPx: 16, weight: 400 },
  labelStrong: { ...sans, sizePx: 12, lineHeightPx: 16, weight: 500 },
  tab: { ...sans, sizePx: 11, lineHeightPx: 14, weight: 500 },
} as const satisfies Record<string, TextStyle>;

export const studioSizesPx = {
  round: 32,
  toolbar: 48,
  sideWide: 372,
  sideRegular: 300,
  entry: 34,
  branch: 13,
  day: 60,
  dayMark: 6,
  dayDash: 12,
  dayDashHeight: 3,
  pill: 26,
  row: 38,
  weekRow: 28,
  weekRowMost: 46,
  nightRow: 34,
  nightBar: 36,
  nightName: 118,
  nightScore: 78,
  nightTime: 84,
  nightNamePhone: 88,
  nightScorePhone: 32,
  nightTimePhone: 72,
  weekMeter: 200,
  meter: 6,
  columns: 250,
  columnsLeast: 150,
  columnsPhone: 200,
  columnRoom: 26,
  columnGap: 10,
  columnGapPhone: 5,
  columnLabels: 24,
  thin: 64,
  thinFitted: 24,
  thinTall: 110,
  thinTallFitted: 80,
  thinLarge: 200,
  thinGap: 3,
  thinLeast: 3,
  swatch: 10,
  matrixNames: 36,
  matrixMonths: 20,
  matrixCellLeast: 7,
  matrixGapLeast: 2,
  matrixCellPhone: 15,
  matrixGapPhone: 4,
  matrixName: 16,
  dotPitch: 30,
  dots: 204,
  dotSlot: 44,
  dotSlotPhone: 18,
  ring: 96,
  ringStroke: 8,
  sheetEntry: 44,
  spanWide: 1144,
  spanRegular: 900,
  fullStrip: 700,
  contentMax: 1760,
} as const;

export const studioRadiiPx = {
  block: 14,
  day: 16,
  entry: 9,
  column: 10,
  columnPhone: 7,
  night: 4,
  thin: 3,
  tabBar: 24,
  tab: 18,
} as const;

export const studioShares = {
  matrixGap: 0.14,
  matrixCorner: 0.22,
  dot: 0.8,
} as const;

export const studioMatrixWeeks = {
  least: 22,
} as const;

export const studioDays = {
  full: 14,
  short: 7,
} as const;
