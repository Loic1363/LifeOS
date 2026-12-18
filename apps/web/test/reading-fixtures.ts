import {
  STATISTICS_AREAS,
  STATISTICS_AREA_OF_HABIT,
  STATISTICS_AREA_OF_SERIES,
  STATISTICS_HABITS,
  STATISTICS_SERIES,
  type StatisticsAftermathResponse,
  type StatisticsBestDayMeasure,
  type StatisticsBestDaysResponse,
  type StatisticsDifference,
  type StatisticsDriversResponse,
  type StatisticsHabit,
  type StatisticsProgressResponse,
  type StatisticsSeriesKey,
  type StatisticsVerdict,
} from "@lifeos/contracts";
import { STATISTICS_LAST_DAY, STATISTICS_START } from "./statistics-fixtures";

const COUNTED = {
  start: STATISTICS_START,
  to: STATISTICS_LAST_DAY,
  days: 90,
  state: "enough",
} as const;

export const LOWER: StatisticsDifference = {
  value: -9.2,
  low: -12.4,
  high: -6.1,
  clear: true,
  text: "−9 points",
  intervalText: "−12 to −6 points",
};

export const CROSSING: StatisticsDifference = {
  value: 1.4,
  low: -2,
  high: 4.8,
  clear: false,
  text: "+1 point",
  intervalText: "−2 to +5 points",
};

export const NO_CHANGE: StatisticsDifference = {
  value: 0,
  low: 0,
  high: 0,
  clear: false,
  text: "0 points",
  intervalText: "0 to 0 points",
};

export const DRIVERS_SENTENCE =
  "Unfavorable: 3 or more alcoholic drinks go with a lower sleep score the next night (−9 points).";

export const AFTERMATH_SENTENCE =
  "Clear after 3 or more alcoholic drinks: a lower sleep score until the night that follows. Nothing is clear for the other outcomes.";

export function driversAnswer(
  measure: StatisticsSeriesKey,
  changes: Partial<StatisticsDriversResponse> = {},
): StatisticsDriversResponse {
  const line = (
    habit: StatisticsHabit,
    difference: StatisticsDifference | null,
    daysAfter: number,
    daysWithout: number,
  ) => ({
    habit,
    area: STATISTICS_AREA_OF_HABIT[habit],
    after: { average: daysAfter < 5 ? null : 62.1, days: daysAfter },
    without: { average: daysWithout < 5 ? null : 71.3, days: daysWithout },
    difference,
  });
  return {
    ...COUNTED,
    measure,
    sentence: DRIVERS_SENTENCE,
    habits: [
      line("severalAlcoholicDrinks", LOWER, 12, 76),
      line("run", CROSSING, 40, 49),
      line("outing", null, 3, 86),
      line("gymSession", null, 4, 2),
    ],
    skipped: ["shortNight"],
    ...changes,
  };
}

export function fewDaysDrivers(
  measure: StatisticsSeriesKey,
): StatisticsDriversResponse {
  return driversAnswer(measure, {
    state: "tooFewDays",
    days: 4,
    sentence: "Nothing is clear yet.",
    habits: STATISTICS_HABITS.map((habit) => ({
      habit,
      area: STATISTICS_AREA_OF_HABIT[habit],
      after: { average: null, days: 0 },
      without: { average: null, days: 3 },
      difference: null,
    })),
    skipped: [],
  });
}

export function bestDaysAnswer(
  measure: StatisticsBestDayMeasure,
  changes: Partial<StatisticsBestDaysResponse> = {},
): StatisticsBestDaysResponse {
  return {
    ...COUNTED,
    measure,
    sentence:
      "On days when your mood is 4 or more, against 2 or less: a lower stress the same day (−9 points).",
    daysNeeded: 0,
    best: { limit: 4, days: 24 },
    worst: { limit: 2, days: 21 },
    series: [
      {
        key: "stress",
        momentText: "the same day",
        measuredTogether: measure === "sleepScore",
        best: { average: 28.4, days: 24 },
        worst: { average: 37.6, days: 21 },
        difference: LOWER,
      },
      {
        key: "coffee",
        momentText: "the day before",
        measuredTogether: false,
        best: { average: 1.6, days: 23 },
        worst: { average: null, days: 4 },
        difference: null,
      },
    ],
    ...changes,
  };
}

export function aftermathAnswer(
  trigger: StatisticsHabit,
  outcomes: readonly StatisticsSeriesKey[],
): StatisticsAftermathResponse {
  return {
    ...COUNTED,
    trigger,
    triggerDays: 12,
    sentence: AFTERMATH_SENTENCE,
    rows: outcomes.map((outcome) => {
      const measuredTogether =
        trigger === "shortNight" &&
        STATISTICS_AREA_OF_SERIES[outcome] === "sleep";
      return {
        outcome,
        measuredTogether,
        baseline: { average: measuredTogether ? null : 71.3, days: 48 },
        cells: measuredTogether
          ? []
          : [
              {
                momentText: "the trigger day",
                after: { average: 62.1, days: 12 },
                difference: LOWER,
                strength: 0.8,
              },
              {
                momentText: "the next day",
                after: { average: 70, days: 9 },
                difference: CROSSING,
                strength: 0,
              },
              {
                momentText: "the day after",
                after: { average: null, days: 4 },
                difference: null,
                strength: 0,
              },
              {
                momentText: "the third day",
                after: { average: null, days: 0 },
                difference: null,
                strength: 0,
              },
            ],
      };
    }),
  };
}

export function progressAnswer(
  changes: Partial<StatisticsProgressResponse> = {},
): StatisticsProgressResponse {
  const changeOf = (
    key: StatisticsSeriesKey,
  ): readonly [StatisticsDifference | null, StatisticsVerdict] => {
    switch (key) {
      case "stress":
        return [LOWER, "better"];
      case "sleepScore":
        return [LOWER, "worse"];
      case "coffee":
        return [LOWER, "changed"];
      case "pagesRead":
        return [NO_CHANGE, "unchanged"];
      case "weight":
        return [null, "tooFewDays"];
      default:
        return [CROSSING, "uncertain"];
    }
  };
  return {
    ...COUNTED,
    daysRemaining: 0,
    sentence: "Better since 17 Sep: lower stress (−9 points).",
    areas: STATISTICS_AREAS.map((area) => ({
      area,
      series: STATISTICS_SERIES.filter(
        (key) => STATISTICS_AREA_OF_SERIES[key] === area,
      ).map((key) => {
        const [difference, verdict] = changeOf(key);
        return {
          key,
          first:
            difference === null
              ? { average: null, days: 3 }
              : { average: 40, days: 14 },
          last: { average: 31, days: 13 },
          difference,
          verdict,
        };
      }),
    })),
    ...changes,
  };
}
