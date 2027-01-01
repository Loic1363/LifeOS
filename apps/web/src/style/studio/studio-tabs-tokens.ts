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
import type { CubicBezierPoints, TextStyle } from "../tokens/scale";

interface FourLevels {
  readonly one: string;
  readonly two: string;
  readonly three: string;
  readonly four: string;
}

interface TenColors {
  readonly zero: string;
  readonly one: string;
  readonly two: string;
  readonly three: string;
  readonly four: string;
  readonly five: string;
  readonly six: string;
  readonly seven: string;
  readonly eight: string;
  readonly nine: string;
}

export interface PersonColors {
  readonly fill: TenColors;
  readonly initial: string;
}

interface MarkerColors {
  readonly icon: string;
  readonly halo: string;
}

export interface StudioTabsColors extends StudioColors {
  readonly ground: string;
  readonly closedTab: string;
  readonly hoveredTab: string;
  readonly toggleHover: {
    readonly surface: string;
    readonly edge: string;
  };
  readonly segments: {
    readonly track: string;
    readonly pill: string;
    readonly hover: string;
  };
  readonly compare: {
    readonly rowHover: string;
    readonly axis: string;
  };
  readonly dial: {
    readonly track: string;
    readonly tick: string;
    readonly arc: string;
    readonly end: string;
  };
  readonly tabName: {
    readonly coral: string;
    readonly slate: string;
    readonly social: string;
  };
  readonly matrix: StudioColors["matrix"] & {
    readonly number: Omit<FourLevels, "four">;
    readonly met: string;
    readonly energy: FourLevels;
    readonly sleep: FourLevels;
    readonly sleepNumber: FourLevels;
    readonly social: FourLevels;
    readonly socialNumber: FourLevels;
    readonly area: FourLevels;
    readonly areaNumber: FourLevels;
    readonly weighIn: WeighInColors;
    readonly neutral: string;
    readonly marker: MarkerColors;
  };
  readonly mini: {
    readonly unlit: string;
    readonly lit: string;
    readonly drink: string;
  };
  readonly weekBars: {
    readonly track: string;
    readonly past: string;
    readonly current: string;
  };
  readonly shortfall: FourLevels;
  readonly records: {
    readonly longest: string;
    readonly shortest: string;
    readonly average: string;
  };
  readonly person: PersonColors;
  readonly warning: string;
  readonly overPlan: string;
  readonly insights: InsightsColors;
}

export interface InsightsColors {
  readonly together: string;
  readonly opposite: string;
  readonly cell: string;
  readonly rule: string;
}

const INSIGHTS = {
  dark: {
    together: "#e9e9e9",
    opposite: "#ff7a59",
    cell: "#262626",
    rule: "#2a2a2a",
  },
  light: {
    together: "#3a3a3a",
    opposite: "#c43e1c",
    cell: "#f0f0f0",
    rule: "#e3e3e3",
  },
} as const satisfies Readonly<Record<string, InsightsColors>>;

export interface WeighInColors {
  readonly day: string;
  readonly afterDrinks: string;
}

const SLEEP_CORAL = {
  dark: {
    one: "#b04a33",
    two: "#e16044",
    three: "#ff8b71",
    four: "#ffc7ba",
  },
  light: {
    one: "#d7745e",
    two: "#bf4a30",
    three: "#903824",
    four: "#622619",
  },
} as const satisfies Readonly<Record<string, FourLevels>>;

const SLEEP_NUMBER = {
  dark: { one: "#ffffff", two: "#1c0a06", three: "#1c0a06", four: "#1c0a06" },
  light: { one: "#1c0a06", two: "#ffffff", three: "#ffffff", four: "#ffffff" },
} as const satisfies Readonly<Record<string, FourLevels>>;

const SOCIAL = {
  dark: {
    one: "#b83c71",
    two: "#d8457f",
    three: "#ff5a9c",
    four: "#ffa3c6",
  },
  light: {
    one: "#f20575",
    two: "#c80a62",
    three: "#9c0a4f",
    four: "#6a0736",
  },
} as const satisfies Readonly<Record<string, FourLevels>>;

const SOCIAL_NUMBER = {
  dark: { one: "#ffffff", two: "#1c0710", three: "#1c0710", four: "#1c0710" },
  light: { one: "#1c0710", two: "#ffffff", three: "#ffffff", four: "#ffffff" },
} as const satisfies Readonly<Record<string, FourLevels>>;

const PEOPLE = {
  dark: {
    fill: {
      zero: "#ff8fb8",
      one: "#ffb36b",
      two: "#8ccfff",
      three: "#c7a6ff",
      four: "#8fe0b0",
      five: "#ffd56b",
      six: "#ff9a8b",
      seven: "#7fe0e0",
      eight: "#e7a8f0",
      nine: "#c9e58a",
    },
    initial: "#161616",
  },
  light: {
    fill: {
      zero: "#c2185b",
      one: "#b45309",
      two: "#1d6fb8",
      three: "#6d4bc9",
      four: "#177a4c",
      five: "#806500",
      six: "#c0392b",
      seven: "#0e7a84",
      eight: "#9c2fae",
      nine: "#55760f",
    },
    initial: "#ffffff",
  },
} as const satisfies Readonly<Record<string, PersonColors>>;

const SLATE = {
  dark: {
    one: "#3a4a5a",
    two: "#5f7081",
    three: "#8396a8",
    four: "#a8bccf",
  },
  light: {
    one: "#7d8fa1",
    two: "#5d6d7d",
    three: "#3e4b58",
    four: "#1e2934",
  },
} as const satisfies Readonly<Record<string, FourLevels>>;

export const studioTabsDarkColors: StudioTabsColors = {
  ...studioWideDarkColors,
  ground: "#111111",
  closedTab: "#151515",
  hoveredTab: "#1c1c1c",
  toggleHover: { surface: "#2c2c2c", edge: "#3d3d3d" },
  segments: { track: "#222222", pill: "#3a3a3a", hover: "#2c2c2c" },
  compare: { rowHover: "#202020", axis: "#333333" },
  dial: {
    track: "#262626",
    tick: "#5a5a5a",
    arc: studioWideDarkColors.coralMark,
    end: "#ffffff",
  },
  tabName: {
    coral: studioWideDarkColors.coralText,
    slate: SLATE.dark.four,
    social: SOCIAL.dark.three,
  },
  matrix: {
    ...studioWideDarkColors.matrix,
    number: { one: "#ffffff", two: "#1c0a06", three: "#1c0a06" },
    free: "#2b3744",
    met: SLATE.dark.two,
    stretch: SLATE.dark.four,
    amount: SLATE.dark,
    energy: SLEEP_CORAL.dark,
    sleep: SLEEP_CORAL.dark,
    sleepNumber: SLEEP_NUMBER.dark,
    social: SOCIAL.dark,
    socialNumber: SOCIAL_NUMBER.dark,
    area: SLEEP_CORAL.dark,
    areaNumber: SLEEP_NUMBER.dark,
    weighIn: { day: SLEEP_CORAL.dark.three, afterDrinks: SLEEP_CORAL.dark.one },
    neutral: "#6e6e6e",
    marker: {
      icon: studioWideDarkColors.text,
      halo: studioWideDarkColors.window,
    },
  },
  dot: { ...studioDarkColors.dot, empty: "#333333" },
  mini: { unlit: "#26262a", lit: "#6a6a6a", drink: "#c4563f" },
  weekBars: {
    track: "#333333",
    past: studioWideDarkColors.coral,
    current: studioWideDarkColors.coralMark,
  },
  shortfall: {
    one: SLEEP_CORAL.dark.four,
    two: SLEEP_CORAL.dark.three,
    three: SLEEP_CORAL.dark.two,
    four: SLEEP_CORAL.dark.one,
  },
  records: {
    longest: studioWideDarkColors.coralMark,
    shortest: studioWideDarkColors.coralMarkLow,
    average: "#ffffff",
  },
  person: PEOPLE.dark,
  warning: "#f2c063",
  overPlan: "#f0476d",
  insights: INSIGHTS.dark,
};

export const studioTabsLightColors: StudioTabsColors = {
  ...studioWideLightColors,
  ground: "#f7f7f7",
  closedTab: "#eeeeee",
  hoveredTab: "#e6e6e6",
  toggleHover: {
    surface: "#e6e6e6",
    edge: studioWideLightColors.secondary,
  },
  segments: { track: "#f0f0f0", pill: "#ffffff", hover: "#e6e6e6" },
  compare: { rowHover: "#f7f7f7", axis: "#d9d9d9" },
  dial: {
    track: "#eeeeee",
    tick: "#a0a0a0",
    arc: studioWideLightColors.coralMark,
    end: "#ffffff",
  },
  tabName: {
    coral: studioWideLightColors.coralText,
    slate: SLATE.light.four,
    social: "#b0085a",
  },
  matrix: {
    ...studioWideLightColors.matrix,
    number: { one: "#1c0a06", two: "#ffffff", three: "#ffffff" },
    free: "#8394a6",
    met: SLATE.light.two,
    stretch: SLATE.light.four,
    amount: SLATE.light,
    energy: SLEEP_CORAL.light,
    sleep: SLEEP_CORAL.light,
    sleepNumber: SLEEP_NUMBER.light,
    social: SOCIAL.light,
    socialNumber: SOCIAL_NUMBER.light,
    area: SLEEP_CORAL.light,
    areaNumber: SLEEP_NUMBER.light,
    weighIn: {
      day: SLEEP_CORAL.light.one,
      afterDrinks: SLEEP_CORAL.light.three,
    },
    neutral: "#858585",
    marker: {
      icon: studioWideLightColors.text,
      halo: studioWideLightColors.window,
    },
  },
  dot: { ...studioLightColors.dot, empty: "#e0e0e0" },
  mini: { unlit: "#dcdcdc", lit: "#808080", drink: "#cc5a43" },
  weekBars: {
    track: "#e0e0e0",
    past: SLEEP_CORAL.light.two,
    current: studioWideLightColors.coral,
  },
  shortfall: SLEEP_CORAL.light,
  records: {
    longest: studioWideLightColors.coral,
    shortest: studioWideLightColors.coralMarkLow,
    average: studioWideLightColors.text,
  },
  person: PEOPLE.light,
  warning: "#7a4b00",
  overPlan: "#c8143f",
  insights: INSIGHTS.light,
};

export type StudioTabsArea = "drinks" | "sleep" | "activity" | "heart" | "body";

export interface AreaAccent {
  readonly steps: FourLevels;
  readonly numbers: FourLevels;
  readonly text: string;
  readonly ink: string;
  readonly tint: {
    readonly surface: string;
    readonly text: string;
    readonly count: string;
  };
}

const AREA_INK = "#0a0c1c";

export const studioTabsAreaAccents: Readonly<
  Record<StudioTabsArea, Readonly<Record<"dark" | "light", AreaAccent>>>
> = {
  sleep: {
    dark: {
      steps: {
        one: "#5865e0",
        two: "#6c7eff",
        three: "#9aa6ff",
        four: "#cbd1ff",
      },
      numbers: {
        one: "#ffffff",
        two: AREA_INK,
        three: AREA_INK,
        four: AREA_INK,
      },
      text: "#9aa6ff",
      ink: AREA_INK,
      tint: { surface: "#262b55", text: "#b3bcff", count: "#cbd1ff" },
    },
    light: {
      steps: {
        one: "#8068fa",
        two: "#664af8",
        three: "#4628d0",
        four: "#2c1891",
      },
      numbers: {
        one: AREA_INK,
        two: "#ffffff",
        three: "#ffffff",
        four: "#ffffff",
      },
      text: "#4628d0",
      ink: AREA_INK,
      tint: { surface: "#e6e1fe", text: "#3a1fb3", count: "#2c1891" },
    },
  },
  drinks: {
    dark: {
      steps: {
        one: "#1c76b0",
        two: "#1c91d8",
        three: "#62b8ee",
        four: "#acdaf7",
      },
      numbers: {
        one: "#ffffff",
        two: AREA_INK,
        three: AREA_INK,
        four: AREA_INK,
      },
      text: "#62b8ee",
      ink: AREA_INK,
      tint: { surface: "#14354d", text: "#8ccbf3", count: "#acdaf7" },
    },
    light: {
      steps: {
        one: "#2786c9",
        two: "#136cb2",
        three: "#0c4f86",
        four: "#07325a",
      },
      numbers: {
        one: AREA_INK,
        two: "#ffffff",
        three: "#ffffff",
        four: "#ffffff",
      },
      text: "#0c4f86",
      ink: AREA_INK,
      tint: { surface: "#dcecf8", text: "#0c4f86", count: "#07325a" },
    },
  },
  activity: {
    dark: {
      steps: {
        one: "#1d8b72",
        two: "#27b393",
        three: "#6fd3b9",
        four: "#b8ecdf",
      },
      numbers: {
        one: AREA_INK,
        two: AREA_INK,
        three: AREA_INK,
        four: AREA_INK,
      },
      text: "#6fd3b9",
      ink: AREA_INK,
      tint: { surface: "#123b31", text: "#8fdcc8", count: "#b8ecdf" },
    },
    light: {
      steps: {
        one: "#11937a",
        two: "#0c7562",
        three: "#0a5a4a",
        four: "#063d31",
      },
      numbers: {
        one: AREA_INK,
        two: "#ffffff",
        three: "#ffffff",
        four: "#ffffff",
      },
      text: "#0a5a4a",
      ink: AREA_INK,
      tint: { surface: "#dcf3ec", text: "#0a5a4a", count: "#063d31" },
    },
  },
  heart: {
    dark: {
      steps: {
        one: "#b85ebd",
        two: "#ec74f0",
        three: "#f3a7f5",
        four: "#fad6fb",
      },
      numbers: {
        one: AREA_INK,
        two: AREA_INK,
        three: AREA_INK,
        four: AREA_INK,
      },
      text: "#f3a7f5",
      ink: AREA_INK,
      tint: { surface: "#45213f", text: "#f5b8f6", count: "#fad6fb" },
    },
    light: {
      steps: {
        one: "#bf59c6",
        two: "#9d37a4",
        three: "#76267c",
        four: "#4f1853",
      },
      numbers: {
        one: AREA_INK,
        two: "#ffffff",
        three: "#ffffff",
        four: "#ffffff",
      },
      text: "#76267c",
      ink: AREA_INK,
      tint: { surface: "#f6e3f7", text: "#76267c", count: "#4f1853" },
    },
  },
  body: {
    dark: {
      steps: {
        one: "#b85a33",
        two: "#d86e41",
        three: "#eea27f",
        four: "#f8d6c3",
      },
      numbers: {
        one: "#ffffff",
        two: AREA_INK,
        three: AREA_INK,
        four: AREA_INK,
      },
      text: "#eea27f",
      ink: AREA_INK,
      tint: { surface: "#45261a", text: "#f5bfa3", count: "#f8d6c3" },
    },
    light: {
      steps: {
        one: "#dd5902",
        two: "#b0480c",
        three: "#86360a",
        four: "#5a2406",
      },
      numbers: {
        one: AREA_INK,
        two: "#ffffff",
        three: "#ffffff",
        four: "#ffffff",
      },
      text: "#86360a",
      ink: AREA_INK,
      tint: { surface: "#fce8dc", text: "#86360a", count: "#5a2406" },
    },
  },
};

function withDarkAccent(
  colors: StudioTabsColors,
  { steps, numbers, text, ink, tint }: AreaAccent,
): StudioTabsColors {
  return {
    ...colors,
    coral: steps.two,
    onCoral: ink,
    coralText: text,
    coralMark: steps.three,
    coralMarkLow: steps.one,
    worse: text,
    worsePill: { text: tint.text, surface: tint.surface },
    pill: { ...colors.pill, coral: { text: tint.text, surface: tint.surface } },
    dial: { ...colors.dial, arc: steps.three },
    tabName: { ...colors.tabName, coral: text },
    matrix: {
      ...colors.matrix,
      drinks: { one: steps.one, two: steps.two, three: steps.four },
      drank: steps.two,
      number: { one: numbers.one, two: numbers.two, three: numbers.four },
      energy: steps,
      sleep: steps,
      sleepNumber: numbers,
      area: steps,
      areaNumber: numbers,
      weighIn: { day: steps.three, afterDrinks: steps.one },
    },
    dot: { ...colors.dot, drink: steps.two, over: steps.four },
    mini: { ...colors.mini, drink: steps.two },
    weekBars: { ...colors.weekBars, past: steps.two, current: steps.three },
    shortfall: {
      one: steps.four,
      two: steps.three,
      three: steps.two,
      four: steps.one,
    },
    records: { ...colors.records, longest: steps.three, shortest: steps.one },
  };
}

function withLightAccent(
  colors: StudioTabsColors,
  { steps, numbers, text, ink, tint }: AreaAccent,
): StudioTabsColors {
  return {
    ...colors,
    coral: steps.one,
    onCoral: ink,
    coralText: text,
    coralMark: steps.two,
    coralMarkLow: steps.three,
    worse: text,
    worsePill: { text: tint.text, surface: tint.surface },
    pill: { ...colors.pill, coral: { text: tint.text, surface: tint.surface } },
    dial: { ...colors.dial, arc: steps.two },
    tabName: { ...colors.tabName, coral: text },
    matrix: {
      ...colors.matrix,
      drinks: { one: steps.one, two: steps.two, three: steps.four },
      drank: steps.one,
      number: { one: numbers.one, two: numbers.two, three: numbers.four },
      energy: steps,
      sleep: steps,
      sleepNumber: numbers,
      area: steps,
      areaNumber: numbers,
      weighIn: { day: steps.one, afterDrinks: steps.three },
    },
    dot: { ...colors.dot, drink: steps.one, over: steps.two },
    mini: { ...colors.mini, drink: steps.two },
    weekBars: { ...colors.weekBars, past: steps.two, current: steps.one },
    shortfall: steps,
    records: { ...colors.records, longest: steps.one, shortest: steps.three },
  };
}

const SLEEP_GREYS = {
  dark: {
    light: "#a9a9b4",
    shortfall: {
      one: "#c8c8d0",
      two: "#a6a6b0",
      three: "#888892",
      four: "#6e6e78",
    },
  },
  light: {
    light: "#575761",
    shortfall: {
      one: "#8e8e98",
      two: "#74747e",
      three: "#5a5a64",
      four: "#3e3e46",
    },
  },
} as const satisfies Readonly<
  Record<"dark" | "light", { light: string; shortfall: FourLevels }>
>;

function withOwnValues(
  colors: StudioTabsColors,
  { text, tint }: AreaAccent,
): StudioTabsColors {
  return {
    ...colors,
    green: text,
    pill: { ...colors.pill, green: { text: tint.text, surface: tint.surface } },
    worse: colors.secondary,
    worsePill: colors.pill.neutral,
  };
}

function withSleepStages(
  colors: StudioTabsColors,
  { steps }: AreaAccent,
  scheme: "dark" | "light",
): StudioTabsColors {
  const greys = SLEEP_GREYS[scheme];
  return {
    ...colors,
    stage: {
      ...colors.stage,
      deep: steps.three,
      rem: steps.one,
      light: greys.light,
    },
    shortfall: greys.shortfall,
  };
}

const AREAS_WITH_OWN_VALUES: readonly StudioTabsArea[] = [
  "sleep",
  "activity",
  "heart",
  "body",
];

export function studioTabsColorsOf(
  scheme: "dark" | "light",
  area: StudioTabsArea | undefined,
): StudioTabsColors {
  const colors =
    scheme === "dark" ? studioTabsDarkColors : studioTabsLightColors;
  if (area === undefined) {
    return colors;
  }
  const accent = studioTabsAreaAccents[area][scheme];
  const accented =
    scheme === "dark"
      ? withDarkAccent(colors, accent)
      : withLightAccent(colors, accent);
  const valued = AREAS_WITH_OWN_VALUES.includes(area)
    ? withOwnValues(accented, accent)
    : accented;
  return area === "sleep" ? withSleepStages(valued, accent, scheme) : valued;
}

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
  barValueSmall: { ...sans, sizePx: 11, lineHeightPx: 20, weight: 600 },
  ringFigure: { ...sans, sizePx: 30, lineHeightPx: 34, weight: 600 },
  ringUnit: { ...sans, sizePx: 14, lineHeightPx: 18, weight: 500 },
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
  tabRise: 5,
  tabLift: 3,
  waveRoom: 2,
  mini: 7,
  miniGap: 3,
  tabChartLeast: 40,
  miniHeight: 46,
  miniWide: 130,
  stageColumn: 26,
  stageColumns: 300,
  rangeRow: 21,
  rangeBar: 8,
  rangeName: 96,
  miniCell: 5,
  miniCellGap: 2,
  miniStack: 6,
  miniStackGap: 3,
  miniStageGap: 3,
  chip: 26,
  labelShift: 6,
  segment: 26,
  segmentPad: 3,
  dumbbell: 14,
  dumbbellDot: 9,
  dumbbellRing: 2,
  dumbbellLine: 2,
  compareShift: 5,
  dial: 220,
  dialRing: 12,
  dialTick: 5,
  dialTickLong: 10,
  dialTickGap: 4,
  dialLabelGap: 12,
  dialEnd: 3,
  dialSide: 150,
  marker: 7,
  markerHalo: 1,
  markerOutset: 2,
  markerKey: 12,
  revealShift: 6,
  info: 16,
  infoBox: 340,
  infoGap: 4,
  infoMargin: 8,
  keyGap: 2,
  nightBar: 24,
  nightBarGapLeast: 2,
  nightBarRoom: 30,
  nightBarsPlot: 120,
  nightBarsFoot: 40,
  goalLabel: 36,
  weekBar: 8,
  weekLabel: 40,
  weekValue: 28,
  weekRow: 28,
  strip: 32,
  stripGap: 3,
  stripBarLeast: 2,
  recordBar: 6,
  recordTick: 14,
  recordTickWidth: 2,
  ring: 140,
  ringDeep: 16,
  ringStage: 10,
  ringGrow: 3,
  ringGap: 2,
  ringAside: 160,
  miniBar: 8,
  miniBarGap: 4,
  miniBars: 36,
  avatar: 26,
  avatarSmall: 22,
  avatarGap: 4,
  bubbles: 280,
  bubbleGap: 6,
  bubbleNameRoom: 8,
  personBar: 8,
  quietBar: 4,
  emptyBar: 6,
  meter: 10,
  eveningRow: 30,
  eveningBar: 12,
  eveningDate: 88,
  outingRow: 52,
  socialBarsPlot: 236,
  pointsBarRoom: 36,
  dayLinePlot: 200,
  dayLineStroke: 2,
  dayLineAverage: 1.5,
  dayLineDash: 4,
  dayLineDot: 5,
  dayLineHalo: 3,
  dayLineAxis: 34,
  dayLineInset: 6,
  dayLineFoot: 22,
  garminBarsPlot: 182,
  thousandsBarRoom: 52,
  levelStack: 26,
  levelStackGap: 2,
  rangeColumn: 12,
  rangeColumnLeast: 4,
  runRow: 30,
  runDate: 96,
  runBar: 8,
  runValue: 76,
  weightLine: 1.5,
  weightPlotLeast: 280,
  weightAxis: 40,
  weightFoot: 26,
  weightTop: 20,
  weightTickRoom: 64,
  weightBadge: 13,
  weightBadgeRoom: 30,
  weightBadgeRing: 2,
  weightRing: 6,
  weightStart: 4,
  weightEstimate: 3,
  weightDot: 5,
  weightLabelGap: 8,
  weightHatch: 7,
  weightHatchLine: 3,
  bandEdgeDash: 2,
  bandEdgeGap: 3,
  targetDash: 2,
  targetGap: 4,
  projectionDash: 6,
  projectionGap: 6,
  zeroBarsPlot: 150,
  zeroBar: 22,
  zeroBarLeast: 2,
  zeroBarFoot: 40,
  zeroBarSlot: 38,
  timelineDot: 12,
  timelineRow: 44,
  insightsCell: 40,
  insightsCellInset: 3,
  insightsDotLight: 12,
  insightsDotClear: 20,
  insightsDotStrong: 28,
  insightsKeyDot: 9,
  insightsColumnRoom: 150,
  insightsMatrixLeast: 360,
  insightsDetail: 420,
  insightsScatter: 260,
  insightsScatterPad: 20,
  insightsPoint: 4,
  insightsDumbbellRow: 44,
  insightsDumbbellDot: 7,
  insightsDumbbellBar: 3,
  insightsDumbbellLabel: 14,
  insightsHabitName: 240,
  insightsAftermathPlot: 170,
  insightsAftermathBar: 44,
  insightsAftermathLeast: 2,
  insightsWhisker: 8,
  insightsCurve: 90,
  insightsCurveWidth: 240,
  insightsCurvePad: 14,
  insightsCurveStroke: 2.5,
  insightsProgressLine: 1.5,
  insightsTileLeast: 220,
  insightsTileGap: 16,
} as const;

export const studioTabsRadiiPx = {
  ...studioRadiiPx,
  panel: 20,
  chip: 8,
  mini: 2,
  nightBar: 6,
  strip: 3,
  miniBar: 2,
  eveningBar: 6,
  meter: 5,
  levelStack: 4,
  rangeColumn: 6,
  runBar: 4,
  insightsCell: 9,
  insightsTile: 16,
  insightsBar: 7,
} as const;

export const studioTabsMotionMs = {
  tabHover: 280,
  wave: 600,
  waveStep: 24,
  listLine: 300,
  listLineStep: 40,
  listLineExtra: 120,
  labelSwap: 220,
  listRow: 320,
  segmentSlide: 320,
  compareMove: 450,
  compareSwap: 220,
  lineDraw: 500,
  lineDrawDelay: 150,
  dialDraw: 1100,
  dialDrawDelay: 150,
  dialEndFade: 200,
  dialCount: 900,
  reveal: 300,
  markerFade: 200,
  markerFadeDelay: 150,
  barGrow: 700,
  barGrowStep: 35,
  weekGrowStep: 60,
  barFade: 200,
  stripStep: 18,
  recordGrowStep: 120,
  loupe: 180,
  ringDraw: 1000,
  ringStep: 200,
  ringGrow: 180,
  miniStep: 40,
  bubbleGrow: 600,
  bubbleStep: 70,
  rangeStep: 50,
  figureRise: 500,
  figureStep: 80,
  dayLineDraw: 1200,
  dayLineDot: 500,
  dayLineFade: 900,
  dayLineFadeDelay: 400,
  timelineStep: 80,
  insightsPop: 500,
  insightsPopStep: 50,
  insightsRise: 500,
  insightsRiseStep: 60,
  insightsDraw: 1100,
  insightsDrawDelay: 200,
  insightsGrow: 700,
  insightsGrowStep: 80,
  insightsPoints: 600,
} as const;

const SETTLING: CubicBezierPoints = [0.2, 0.8, 0.2, 1];

export const studioTabsEasings = {
  tabHover: SETTLING,
  wave: [0.3, 0.7, 0.3, 1],
  list: SETTLING,
  compare: SETTLING,
  fade: [0.4, 0, 0.2, 1],
  dialDraw: SETTLING,
  countUp: [0, 0, 0.58, 1],
  reveal: SETTLING,
  barGrow: SETTLING,
  loupe: SETTLING,
  ringDraw: SETTLING,
  bubble: SETTLING,
  figureRise: SETTLING,
  insights: SETTLING,
} as const satisfies Readonly<Record<string, CubicBezierPoints>>;

export const studioTabsFactors = {
  waveScale: 1.3,
  waveBrightness: 1.4,
  listLineFirst: 1.25,
  listLineSecond: 0.7,
  listLineThird: 1.1,
  dotGrow: 1.25,
  press: 0.94,
  barFaded: 0.4,
  loupeCenter: 1.32,
  loupeNear: 1.14,
  loupeFar: 1.05,
  miniPast: 0.45,
  dayLineArea: 0.14,
  bandFill: 0.05,
  bandHatch: 0.1,
  insightsPoint: 0.7,
  insightsAftermathHalf: 0.36,
  insightsQuiet: 0.75,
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
  insightsLabelTurn: "40deg",
} as const;
