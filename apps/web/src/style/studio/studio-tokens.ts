import type { TextStyle } from "../tokens/scale";

export interface StudioPair {
  readonly text: string;
  readonly surface: string;
}

export interface StudioColors {
  readonly source: string;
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
}

export const studioDarkColors: StudioColors = {
  source: "#151518",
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
};

export const studioLightColors: StudioColors = {
  source: "#f1f1f4",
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
};

export const studioWideDarkColors: StudioColors = {
  ...studioDarkColors,
  source: "#111111",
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
};

export const studioWideLightColors: StudioColors = {
  ...studioLightColors,
  source: "#f7f7f7",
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
};

const sans = { family: "sans" } as const;

export const studioTextStyles = {
  title: { ...sans, sizePx: 26, lineHeightPx: 32, weight: 600 },
  titlePhone: { ...sans, sizePx: 28, lineHeightPx: 34, weight: 600 },
  date: { ...sans, sizePx: 14, lineHeightPx: 20, weight: 400 },
  sentence: { ...sans, sizePx: 17, lineHeightPx: 30, weight: 500 },
  sentenceSmall: { ...sans, sizePx: 16, lineHeightPx: 30, weight: 500 },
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
  sourceWide: 256,
  sourceRegular: 240,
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
  ring: 96,
  ringStroke: 8,
  sheetEntry: 44,
  spanWide: 1400,
  spanRegular: 1140,
  spanFolded: 900,
  fullStrip: 700,
  contentMax: 1600,
  revealStrip: 12,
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

export const studioDelaysMs = {
  reveal: 150,
  hide: 300,
} as const;

export const studioDays = {
  full: 14,
  short: 7,
} as const;
