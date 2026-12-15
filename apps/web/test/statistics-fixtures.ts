import {
  STATISTICS_SERIES,
  type StatisticsArea,
  type StatisticsInsightsResponse,
  type StatisticsLink,
  type StatisticsPeriodDays,
  type StatisticsReadiness,
  type StatisticsSeries,
  type StatisticsSeriesKey,
  type StatisticsUnit,
} from "@lifeos/contracts";
import { addDays } from "../src/data";

export const STATISTICS_LAST_DAY = "2026-12-15";

const KINDS: Readonly<
  Record<StatisticsSeriesKey, readonly [StatisticsArea, StatisticsUnit]>
> = {
  weight: ["body", "kilograms"],
  sleepScore: ["sleep", "score"],
  sleepDuration: ["sleep", "seconds"],
  deepSleep: ["sleep", "seconds"],
  steps: ["activity", "steps"],
  runningDistance: ["activity", "metres"],
  restingHeartRate: ["heart", "beatsPerMinute"],
  stress: ["heart", "score"],
  bodyBattery: ["heart", "score"],
  alcoholicDrinks: ["drinks", "drinks"],
  coffee: ["drinks", "cups"],
  water: ["drinks", "millilitres"],
  outings: ["social", "outings"],
  mood: ["neutral", "outOfFive"],
  energy: ["neutral", "outOfFive"],
  gymSets: ["gym", "sets"],
  englishTime: ["learning", "seconds"],
  pagesRead: ["learning", "pages"],
  newWords: ["learning", "words"],
};

export const ENOUGH_DAYS: StatisticsReadiness = {
  state: "enough",
  pairedDays: 89,
  daysNeeded: 0,
};
export const TWELVE_DAYS: StatisticsReadiness = {
  state: "tooFewDays",
  pairedDays: 12,
  daysNeeded: 9,
};
export const NO_DAY: StatisticsReadiness = {
  state: "noData",
  pairedDays: 0,
  daysNeeded: 21,
};

export function statisticsSeries(
  key: StatisticsSeriesKey,
  days: StatisticsPeriodDays,
  valueAt: (index: number) => number | null = () => null,
): StatisticsSeries {
  const [area, unit] = KINDS[key];
  const values = Array.from({ length: days }, (_, index) => valueAt(index));
  return {
    key,
    area,
    unit,
    values,
    averages: days === 30 ? null : values,
    weekdays: Array.from({ length: 7 }, () => ({ average: null, days: 0 })),
  };
}

export const DRINKS_LINK: StatisticsLink = {
  first: "alcoholicDrinks",
  second: "sleepScore",
  direction: "opposite",
  strength: "strong",
  delay: "nextNight",
  days: 88,
  text: "More alcoholic drinks go with a lower sleep score",
  delayText: "the next night",
};

export const COFFEE_LINK: StatisticsLink = {
  first: "coffee",
  second: "sleepDuration",
  direction: "opposite",
  strength: "light",
  delay: "nextNight",
  days: 80,
  text: "More coffees go with a shorter night",
  delayText: "the next night",
};

export function statisticsAnswer(
  days: StatisticsPeriodDays,
  changes: Partial<StatisticsInsightsResponse> = {},
): StatisticsInsightsResponse {
  return {
    days,
    from: addDays(STATISTICS_LAST_DAY, 1 - days),
    to: STATISTICS_LAST_DAY,
    series: STATISTICS_SERIES.map((key) => statisticsSeries(key, days)),
    links: [],
    readiness: NO_DAY,
    sentences: { day: null, week: null, readiness: NO_DAY },
    ...changes,
  };
}

export function linkedStatistics(
  days: StatisticsPeriodDays,
): StatisticsInsightsResponse {
  const valueOf: Partial<
    Record<StatisticsSeriesKey, (index: number) => number | null>
  > = {
    alcoholicDrinks: (index) => (index === days - 1 ? null : index % 3),
    sleepScore: (index) => 60 + (index % 10),
    sleepDuration: (index) => 25200 + (index % 4) * 600,
    coffee: () => 2,
  };
  const weekdays = Array.from({ length: 7 }, (_, index) => ({
    average: index === 0 ? null : index,
    days: index === 0 ? 1 : 12,
  }));
  return statisticsAnswer(days, {
    series: STATISTICS_SERIES.map((key) => ({
      ...statisticsSeries(key, days, valueOf[key]),
      ...(valueOf[key] === undefined ? {} : { weekdays }),
    })),
    links: [DRINKS_LINK, COFFEE_LINK],
    readiness: ENOUGH_DAYS,
    sentences: {
      day: "Yesterday: 3 alcoholic drinks. Over the last 90 days, more alcoholic drinks go with a lower sleep score the next night.",
      week: "This week so far: 1 of 3 gym sessions. Over the last 90 days, more gym sets go with more energy the next day.",
      readiness: ENOUGH_DAYS,
    },
  });
}

export function noStatistics(
  days: StatisticsPeriodDays,
): StatisticsInsightsResponse {
  return statisticsAnswer(days);
}
