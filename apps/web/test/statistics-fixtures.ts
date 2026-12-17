import {
  STATISTICS_AREA_OF_SERIES,
  STATISTICS_SERIES,
  STATISTICS_UNIT_OF_SERIES,
  type StatisticsInsightsResponse,
  type StatisticsLink,
  type StatisticsPeriodDays,
  type StatisticsReadiness,
  type StatisticsSeries,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";
import { addDays } from "../src/data";

export const STATISTICS_LAST_DAY = "2026-12-15";
export const STATISTICS_START = "2026-09-17";

const DAYS_SINCE_START = 90;
const LONGEST_DAILY = 30;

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
  days: number,
  valueAt: (index: number) => number | null = () => null,
): StatisticsSeries {
  const values = Array.from({ length: days }, (_, index) => valueAt(index));
  return {
    key,
    area: STATISTICS_AREA_OF_SERIES[key],
    unit: STATISTICS_UNIT_OF_SERIES[key],
    values,
    averages: days <= LONGEST_DAILY ? null : values,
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

export function shownDays(asked: StatisticsPeriodDays | null): number {
  return Math.min(asked ?? DAYS_SINCE_START, DAYS_SINCE_START);
}

export function statisticsAnswer(
  asked: StatisticsPeriodDays | null,
  changes: Partial<StatisticsInsightsResponse> = {},
): StatisticsInsightsResponse {
  const days = changes.days ?? shownDays(asked);
  return {
    asked,
    days,
    start: STATISTICS_START,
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
  asked: StatisticsPeriodDays | null,
): StatisticsInsightsResponse {
  const days = shownDays(asked);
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
  return statisticsAnswer(asked, {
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

export function fullStatistics(
  asked: StatisticsPeriodDays | null,
): StatisticsInsightsResponse {
  const days = shownDays(asked);
  return statisticsAnswer(asked, {
    series: STATISTICS_SERIES.map((key, position) =>
      statisticsSeries(key, days, (index) => position + (index % 5)),
    ),
    readiness: ENOUGH_DAYS,
  });
}

export function noStatistics(
  asked: StatisticsPeriodDays | null,
): StatisticsInsightsResponse {
  return statisticsAnswer(asked);
}

export function phasedNights(
  asked: StatisticsPeriodDays | null,
): StatisticsInsightsResponse {
  const days = shownDays(asked);
  const valueOf: Partial<
    Record<StatisticsSeriesKey, (index: number) => number | null>
  > = {
    weight: (index) => 102 - index * 0.02,
    deepSleep: () => 5400,
    lightSleep: () => 14400,
    remSleep: (index) => (index === days - 2 ? null : 6120),
    awakeTime: () => 600,
    steps: (index) => 8000 + index,
    sleepScore: (index) => 60 + (index % 10),
    stress: (index) => 30 + (index % 4),
  };
  return statisticsAnswer(asked, {
    series: STATISTICS_SERIES.map((key) =>
      statisticsSeries(key, days, valueOf[key]),
    ),
    readiness: ENOUGH_DAYS,
  });
}
