export const STATISTIC_SERIES_KEYS = [
  "weight",
  "sleepScore",
  "sleepDuration",
  "deepSleep",
  "lightSleep",
  "remSleep",
  "awakeTime",
  "steps",
  "runningDistance",
  "restingHeartRate",
  "stress",
  "bodyBattery",
  "alcoholicDrinks",
  "coffee",
  "water",
  "outings",
  "mood",
  "energy",
  "gymSets",
  "englishTime",
  "pagesRead",
  "newWords",
] as const;

export const STATISTIC_AREAS = [
  "body",
  "sleep",
  "activity",
  "heart",
  "drinks",
  "social",
  "neutral",
  "gym",
  "learning",
] as const;

export const STATISTIC_UNITS = [
  "kilograms",
  "score",
  "seconds",
  "steps",
  "metres",
  "beatsPerMinute",
  "drinks",
  "cups",
  "millilitres",
  "outings",
  "outOfFive",
  "sets",
  "pages",
  "words",
] as const;

export type StatisticSeriesKey = (typeof STATISTIC_SERIES_KEYS)[number];
export type StatisticArea = (typeof STATISTIC_AREAS)[number];
export type StatisticUnit = (typeof STATISTIC_UNITS)[number];

export interface StatisticSeriesDefinition {
  readonly area: StatisticArea;
  readonly unit: StatisticUnit;
  readonly ofTheNight: boolean;
  readonly knownToday: boolean;
}

function daily(
  area: StatisticArea,
  unit: StatisticUnit,
): StatisticSeriesDefinition {
  return { area, unit, ofTheNight: false, knownToday: false };
}

function nightly(unit: StatisticUnit): StatisticSeriesDefinition {
  return { area: "sleep", unit, ofTheNight: true, knownToday: true };
}

export const STATISTIC_SERIES: Readonly<
  Record<StatisticSeriesKey, StatisticSeriesDefinition>
> = {
  weight: { ...daily("body", "kilograms"), knownToday: true },
  sleepScore: nightly("score"),
  sleepDuration: nightly("seconds"),
  deepSleep: nightly("seconds"),
  lightSleep: nightly("seconds"),
  remSleep: nightly("seconds"),
  awakeTime: nightly("seconds"),
  steps: daily("activity", "steps"),
  runningDistance: daily("activity", "metres"),
  restingHeartRate: { ...daily("heart", "beatsPerMinute"), knownToday: true },
  stress: daily("heart", "score"),
  bodyBattery: daily("heart", "score"),
  alcoholicDrinks: daily("drinks", "drinks"),
  coffee: daily("drinks", "cups"),
  water: daily("drinks", "millilitres"),
  outings: daily("social", "outings"),
  mood: daily("neutral", "outOfFive"),
  energy: daily("neutral", "outOfFive"),
  gymSets: daily("gym", "sets"),
  englishTime: daily("learning", "seconds"),
  pagesRead: daily("learning", "pages"),
  newWords: daily("learning", "words"),
};

export function isStatisticSeriesKey(text: string): text is StatisticSeriesKey {
  return Object.hasOwn(STATISTIC_SERIES, text);
}

const LINKED_BY_CONSTRUCTION: readonly (readonly StatisticSeriesKey[])[] = [
  [
    "sleepScore",
    "sleepDuration",
    "deepSleep",
    "lightSleep",
    "remSleep",
    "awakeTime",
    "bodyBattery",
  ],
  ["restingHeartRate", "stress", "bodyBattery"],
  ["stress", "sleepScore"],
  ["steps", "runningDistance", "bodyBattery"],
];

export function areLinkedByConstruction(
  first: StatisticSeriesKey,
  second: StatisticSeriesKey,
): boolean {
  return LINKED_BY_CONSTRUCTION.some(
    (group) => group.includes(first) && group.includes(second),
  );
}
