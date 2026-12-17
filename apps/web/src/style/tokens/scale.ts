export const fontFamilies = {
  sans: '"Onest", system-ui, sans-serif',
} as const;

export type FontFamilyName = keyof typeof fontFamilies;

export interface TextStyle {
  readonly family: FontFamilyName;
  readonly sizePx: number;
  readonly lineHeightPx: number;
  readonly weight: 400 | 500 | 600;
}

export const textStyles = {
  tick: { family: "sans", sizePx: 11, lineHeightPx: 16, weight: 400 },
  label: { family: "sans", sizePx: 12, lineHeightPx: 16, weight: 500 },
  caption: { family: "sans", sizePx: 12, lineHeightPx: 16, weight: 400 },
  captionStrong: { family: "sans", sizePx: 12, lineHeightPx: 16, weight: 500 },
  body: { family: "sans", sizePx: 13, lineHeightPx: 20, weight: 400 },
  bodyStrong: { family: "sans", sizePx: 13, lineHeightPx: 20, weight: 500 },
  bodyLarge: { family: "sans", sizePx: 14, lineHeightPx: 20, weight: 400 },
  bodyLargeStrong: {
    family: "sans",
    sizePx: 14,
    lineHeightPx: 20,
    weight: 500,
  },
  title: { family: "sans", sizePx: 14, lineHeightPx: 20, weight: 600 },
  reading: { family: "sans", sizePx: 16, lineHeightPx: 24, weight: 400 },
  timerUnit: { family: "sans", sizePx: 16, lineHeightPx: 24, weight: 400 },
  headingSm: { family: "sans", sizePx: 16, lineHeightPx: 24, weight: 600 },
  scoreUnit: { family: "sans", sizePx: 20, lineHeightPx: 28, weight: 400 },
  heading: { family: "sans", sizePx: 20, lineHeightPx: 28, weight: 600 },
  term: { family: "sans", sizePx: 24, lineHeightPx: 32, weight: 600 },
  display: { family: "sans", sizePx: 28, lineHeightPx: 32, weight: 600 },
  figure: { family: "sans", sizePx: 30, lineHeightPx: 36, weight: 600 },
  hero: { family: "sans", sizePx: 44, lineHeightPx: 48, weight: 600 },
  timer: { family: "sans", sizePx: 48, lineHeightPx: 56, weight: 600 },
  level: { family: "sans", sizePx: 64, lineHeightPx: 72, weight: 600 },
  scoreNarrow: { family: "sans", sizePx: 96, lineHeightPx: 96, weight: 600 },
  score: { family: "sans", sizePx: 132, lineHeightPx: 132, weight: 600 },
} as const satisfies Record<string, TextStyle>;

export type TextStyleName = keyof typeof textStyles;

export const spacingUnitPx = 4;

export const spacingSteps = [1, 2, 3, 4, 5, 6, 8, 10, 12, 13, 16] as const;

export type SpacingStep = (typeof spacingSteps)[number];

export const radiiPx = {
  sm: 4,
  md: 6,
  lg: 8,
  xl: 12,
  sheet: 14,
  marker: 3,
  full: 999,
} as const;

export const borderWidthsPx = {
  hairline: 1,
  edge: 3,
  focus: 2,
  tileLine: 2,
} as const;

export const sizesPx = {
  sidebar: 232,
  drawer: 280,
  topbar: 56,
  control: 32,
  controlSm: 24,
  controlLg: 40,
  controlDisplay: 56,
  row: 32,
  icon: 16,
  iconSm: 12,
  mark: 20,
  avatar: 20,
  search: 280,
  cardMin: 200,
  swatch: 40,
  contentMax: 1760,
  panel: 560,
  fieldSm: 56,
  fieldMd: 112,
  fieldDate: 176,
  kpiMin: 160,
  memo: 96,
  statusMin: 260,
  tooltipMax: 220,
  stateGlyph: 40,
  stateText: 360,
  markerSm: 10,
  markerMd: 12,
  scoreButton: 40,
  weightField: 120,
  inlineField: 64,
  statusDot: 6,
  sheetAside: 392,
  rewardCard: 400,
  releaseNotes: 360,
  versionColumn: 168,
  achievementTiers: 560,
  scoreSummary: 316,
  timeField: 72,
  switchTrack: 32,
  switchThumb: 14,
  searchWide: 440,
  coverSm: 44,
  coverMd: 88,
  coverLg: 136,
  libraryRowMin: 320,
  episodeCode: 36,
  videoThumbnailSm: 96,
  videoThumbnailMd: 160,
  videoThumbnailLg: 240,
  wordTerm: 240,
  wordPlace: 280,
  choiceMark: 16,
  vocabularyTerm: 336,
  vocabularyMeaning: 360,
  vocabularyPage: 64,
  vocabularyContextMin: 240,
  figureSm: 64,
  figureLg: 240,
  themePreview: 240,
  themePreviewHeight: 144,
  themePreviewRail: 48,
  themePreviewSegment: 3,
  themePreviewSegmentGap: 2,
  guideMenu: 208,
  fileTile: 176,
  fileThumbnail: 128,
  fileNavigation: 248,
  fileNavigationMin: 176,
  fileNavigationMax: 480,
  filePreview: 360,
  filePreviewMin: 240,
  filePreviewMax: 720,
  fileColumnName: 420,
  fileColumnDate: 176,
  fileColumnType: 128,
  fileColumnSize: 96,
  fileColumnFolder: 260,
  fileColumnMin: 64,
  fileMenu: 224,
  filePathField: 320,
  uploadPanel: 360,
  planName: 260,
  planNext: 220,
  planStreak: 148,
  groupedListName: 200,
  groupedListArea: 104,
  groupedListAligned: 960,
  heroWide: 1200,
  heroNarrow: 640,
  atlasRail: 376,
  atlasSplit: 1120,
  atlasHeroWide: 1000,
  atlasHeroNarrow: 640,
  atlasRadar: 352,
  atlasRadarSm: 264,
  sparklineWidth: 168,
  sparklineHeight: 48,
  atlasListName: 240,
  atlasListArea: 120,
  atlasListCompact: 560,
  atlasLoggedMeter: 96,
  atlasTargetShare: 216,
  atlasRoadMap: 280,
  atlasRoadMapMin: 200,
  atlasRoadDetailsWaiting: 325,
  atlasRoadDay: 56,
  insightsSplit: 1120,
  insightsRail: 376,
  insightsTwoColumns: 640,
  insightsSentence: 48,
  insightsSentenceNarrow: 96,
  insightsLinksWaiting: 320,
  insightsWeekdayBar: 56,
  insightsWeekdays: 148,
  insightsPeriod: 20,
  insightsPeriodNarrow: 40,
  insightsSeriesGroup: 160,
  insightsChartNote: 52,
  insightsReadingSentenceShort: 24,
  insightsReadingSentenceNarrow: 120,
  insightsReadingSentenceLongNarrow: 144,
  insightsReadingRow: 64,
  insightsReadingRowNarrow: 128,
  insightsReadingCell: 96,
  insightsReadingCellDay: 76,
  insightsReadingBar: 12,
  seriesSwatch: 20,
  menuMax: 320,
} as const;

export const chartMetricsPx = {
  heightXl: 716,
  heightBoard: 480,
  heightSeriesRow: 96,
  heightLg: 320,
  heightMd: 200,
  heightSm: 132,
  axisWidth: 44,
  axisHeight: 24,
  inset: 12,
  trendInset: 24,
  pointRadius: 3,
  dotRadius: 2,
  markerRadius: 4,
  barRadius: 2,
  barMax: 40,
  barMin: 3,
  segmentGap: 1,
  hatchStep: 6,
  tickSpacing: 96,
  labelGap: 6,
  fallbackWidth: 640,
  progressHeight: 4,
  hatchedProgressHeight: 8,
  trendHeightTall: 200,
  trendTickSpacing: 56,
  insightTick: 6,
  insightTickGap: 3,
  insightRing: 7,
  tickCharacter: 7,
  tickHeight: 12,
  progressHeightThick: 6,
  ringDiameter: 80,
  ringStroke: 8,
  ringDiameterSm: 56,
  ringStrokeSm: 6,
  stackedHeight: 224,
  endDotRadius: 4,
} as const;

export const mapMetricsPx = {
  trackWidth: 4,
  trackCasingWidth: 7,
  markerRadius: 5,
  markerEdgeWidth: 2,
  roadWidth: 1,
  highwayWidth: 2,
  waterwayWidth: 1,
  labelHaloWidth: 1,
  fitMargin: 40,
} as const;

export const calendarMetricsPx = {
  toolbar: 64,
  monthHeading: 32,
  monthDay: 24,
  monthLine: 20,
  monthCompactRow: 72,
  weekRail: 176,
  weekLine: 28,
  dayMark: 8,
  menuMin: 168,
  swatch: 28,
} as const;

export const chartProportions = {
  barGap: 0.35,
  barEdge: 0.15,
  valuePadding: 0.08,
} as const;

export const proportions = {
  cover: "2 / 3",
  video: "16 / 9",
  choiceCompact: "0.6",
} as const;

export const motionMilliseconds = {
  fast: 120,
  timer: 150,
  drawer: 200,
  entrance: 400,
  stagger: 60,
  draw: 600,
  spin: 900,
  countUp: 700,
  ringFill: 700,
} as const;

export type MotionName = keyof typeof motionMilliseconds;

export type CubicBezierPoints = readonly [number, number, number, number];

export const easings = {
  decelerate: [0.16, 1, 0.3, 1],
  standard: [0.4, 0, 0.2, 1],
} as const satisfies Readonly<Record<string, CubicBezierPoints>>;

export type EasingName = keyof typeof easings;

export const spriteMilliseconds = {
  idleFrame: 400,
  walkFrame: [170, 110, 75],
} as const;

export const chestMilliseconds = {
  closed: 250,
  frame: 110,
  count: 700,
  hold: 800,
  tick: 40,
} as const;

export const opacities = {
  disabled: "0.45",
  chartActive: "0.7",
  layerFill: "0.22",
  layerDimmed: "0.2",
} as const;

export const gutterPx = {
  narrow: 16,
  regular: 24,
  wide: 32,
} as const;

export const breakpointsPx = {
  narrow: 768,
  split: 1280,
  wide: 1600,
} as const;

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export const defaultScale = {
  fontFamilies,
  textStyles,
  spacingUnitPx,
  radiiPx,
  borderWidthsPx,
  sizesPx,
  gutterPx,
  chartMetricsPx,
  chartProportions,
  mapMetricsPx,
  calendarMetricsPx,
  proportions,
  opacities,
  breakpointsPx,
  motionMilliseconds,
  easings,
  spriteMilliseconds,
  chestMilliseconds,
} as const;

type Numbers<Tokens> = Readonly<Record<keyof Tokens, number>>;

type Texts<Tokens> = Readonly<Record<keyof Tokens, string>>;

export interface ThemeScale {
  readonly fontFamilies: Texts<typeof fontFamilies>;
  readonly textStyles: Readonly<Record<TextStyleName, TextStyle>>;
  readonly spacingUnitPx: number;
  readonly radiiPx: Numbers<typeof radiiPx>;
  readonly borderWidthsPx: Numbers<typeof borderWidthsPx>;
  readonly sizesPx: Numbers<typeof sizesPx>;
  readonly gutterPx: Numbers<typeof gutterPx>;
  readonly chartMetricsPx: Numbers<typeof chartMetricsPx>;
  readonly chartProportions: Numbers<typeof chartProportions>;
  readonly mapMetricsPx: Numbers<typeof mapMetricsPx>;
  readonly calendarMetricsPx: Numbers<typeof calendarMetricsPx>;
  readonly proportions: Texts<typeof proportions>;
  readonly opacities: Texts<typeof opacities>;
  readonly breakpointsPx: Numbers<typeof breakpointsPx>;
  readonly motionMilliseconds: Numbers<typeof motionMilliseconds>;
  readonly easings: Readonly<Record<EasingName, CubicBezierPoints>>;
  readonly spriteMilliseconds: {
    readonly idleFrame: number;
    readonly walkFrame: readonly number[];
  };
  readonly chestMilliseconds: Numbers<typeof chestMilliseconds>;
}

export type StickyTopsPx = Numbers<typeof gutterPx>;

export function stickyTopsPx({
  sizesPx,
  gutterPx,
}: Pick<ThemeScale, "sizesPx" | "gutterPx">): StickyTopsPx {
  return {
    narrow: sizesPx.topbar + gutterPx.narrow,
    regular: sizesPx.topbar + gutterPx.regular,
    wide: sizesPx.topbar + gutterPx.wide,
  };
}

export interface MediaQueries {
  readonly narrow: string;
  readonly belowSplit: string;
  readonly belowWide: string;
  readonly reducedMotion: string;
}

export function mediaQueriesOf(
  breakpoints: ThemeScale["breakpointsPx"],
): MediaQueries {
  return {
    narrow: `(width < ${String(breakpoints.narrow)}px)`,
    belowSplit: `(width < ${String(breakpoints.split)}px)`,
    belowWide: `(width < ${String(breakpoints.wide)}px)`,
    reducedMotion: REDUCED_MOTION_QUERY,
  };
}
