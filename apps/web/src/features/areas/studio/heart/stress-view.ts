import type { CalendarDateText } from "@lifeos/contracts";
import { addDays, isoWeekOf, toLocalDate } from "../../../../data";
import type { Wording } from "../../../../style";
import {
  areaMarkOf,
  type ComparedBar,
  type KeyFigureProps,
  type LevelStack,
  type StackLevel,
  type TonedLine,
} from "../../../../ui";
import {
  garminMatrixOf,
  type GarminMatrix,
} from "../garmin-tabs/garmin-matrix";
import {
  DAYS_OF_A_WEEK,
  STRESS_LEVELS,
  STRESS_LEVEL_TOPS,
  averageBefore,
  byDateOf,
  datesEndingOn,
  highestOf,
  isWeekend,
  lowerIsBrighterLevel,
  meanOf,
  mondaysEndingWith,
  presentReadings,
  readStress,
  readingsOn,
  stressLevelOf,
  type EarlierAverage,
  type QuartileBands,
  type StressLevel,
} from "../garmin-tabs/garmin-tab-days";
import type { HeartTabData } from "./heart-tabs";

export const STRESS_DAYS = 30;
export const STRESS_WEEKS = 12;
export const STRESS_COMPARED_DAYS = 84;
export const STRESS_BANDS: QuartileBands = [25, 35, 48];
const STRESS_MAXIMUM = 100;

const LEVEL_MARKS: Readonly<Record<StressLevel, 1 | 2 | 3 | 4>> = {
  rest: 4,
  low: 3,
  medium: 2,
  high: 1,
};

export function yesterdayOf(data: HeartTabData): CalendarDateText {
  return addDays(data.today, -1);
}

export function yesterdayStressOf(data: HeartTabData): number | null {
  return byDateOf(data.days).get(yesterdayOf(data))?.averageStress ?? null;
}

export function stressAverageOf(data: HeartTabData): EarlierAverage | null {
  return averageBefore(data.days, yesterdayOf(data), readStress);
}

export function levelBoundsOf(level: StressLevel): {
  readonly from: number;
  readonly to: number;
} {
  const index = STRESS_LEVELS.indexOf(level);
  const before = STRESS_LEVELS[index - 1];
  return {
    from: before === undefined ? 0 : STRESS_LEVEL_TOPS[before] + 1,
    to: STRESS_LEVEL_TOPS[level],
  };
}

export interface StressCounter {
  readonly value: string;
  readonly levelIndex: number | null;
  readonly reading: string;
  readonly line: string | null;
  readonly toned: TonedLine | null;
}

export function stressCounterOf(
  data: HeartTabData,
  wording: Wording,
): StressCounter {
  const words = wording.messages.studioHeartTabs;
  const stress = yesterdayStressOf(data);
  if (stress === null) {
    return {
      value: "–",
      levelIndex: null,
      reading: words.stress.noYesterday,
      line: words.stress.noYesterday,
      toned: null,
    };
  }
  const level = stressLevelOf(stress);
  const name = words.stress.levels[level];
  const bounds = levelBoundsOf(level);
  const average = stressAverageOf(data);
  const rounded = average === null ? null : Math.round(average.value);
  return {
    value: String(stress),
    levelIndex: STRESS_LEVELS.indexOf(level),
    reading: words.stress.levelReading(name, bounds.from, bounds.to),
    line: rounded === null ? `${name} · ${words.noAverage}` : null,
    toned:
      rounded === null
        ? null
        : stress < rounded
          ? {
              before: name,
              lead: words.stress.below,
              tone: "better",
              rest: words.stress.yourAverage,
            }
          : stress > rounded
            ? {
                before: name,
                lead: words.stress.above,
                tone: "worse",
                rest: words.stress.yourAverage,
              }
            : {
                before: name,
                lead: words.stress.at,
                tone: "even",
                rest: words.stress.yourAverage,
              },
  };
}

export function stressLevelsOf(wording: Wording): readonly StackLevel[] {
  const words = wording.messages.studioHeartTabs.stress.levels;
  return STRESS_LEVELS.map((level) => ({
    key: level,
    mark: areaMarkOf(LEVEL_MARKS[level]),
    name: words[level],
  }));
}

export interface StressStacks {
  readonly stacks: readonly LevelStack[];
  readonly summary: string;
  readonly empty: boolean;
}

export function stressStacksOf(
  data: HeartTabData,
  wording: Wording,
): StressStacks {
  const { formats, messages } = wording;
  const words = messages.studioHeartTabs;
  const byDate = byDateOf(data.days);
  const through = yesterdayOf(data);
  const mondays = mondaysEndingWith(data.today, STRESS_WEEKS);
  let total = 0;
  const stacks = mondays.map((monday, index): LevelStack => {
    const dates = datesEndingOn(
      addDays(monday, DAYS_OF_A_WEEK - 1),
      DAYS_OF_A_WEEK,
    ).filter((date) => date <= through);
    const levels = presentReadings(readingsOn(byDate, dates, readStress)).map(
      ({ value }) => stressLevelOf(value),
    );
    const counts = STRESS_LEVELS.map(
      (level) => levels.filter((each) => each === level).length,
    );
    total += levels.length;
    const label = formats.formatWeekNumber(isoWeekOf(monday));
    const current = index === mondays.length - 1;
    return {
      key: monday,
      label,
      title: `${label} · ${formats.formatDayMonth(toLocalDate(monday))}`,
      counts,
      valueText: STRESS_LEVELS.map((level, at) =>
        words.stress.levelCount(words.stress.levels[level], counts[at] ?? 0),
      ).join(" · "),
      progress: current,
    };
  });
  return {
    stacks,
    summary:
      total === 0 ? words.stress.noWeeks : words.stress.perWeekSummary(total),
    empty: total === 0,
  };
}

export function stressFiguresOf(
  data: HeartTabData,
  wording: Wording,
): readonly KeyFigureProps[] {
  const { formats, messages } = wording;
  const words = messages.studioHeartTabs;
  const average = stressAverageOf(data);
  const readings = readingsOn(
    byDateOf(data.days),
    datesEndingOn(yesterdayOf(data), STRESS_DAYS),
    readStress,
  );
  const calm = presentReadings(readings).filter(
    ({ value }) => stressLevelOf(value) === "rest",
  ).length;
  const highest = highestOf(readings);
  return [
    average === null
      ? { label: words.average, value: "–", note: words.noAverage }
      : {
          label: words.average,
          value: String(Math.round(average.value)),
          unit: words.stress.ofHundred,
        },
    {
      label: words.stress.calm,
      value: String(calm),
      unit: words.stress.ofDays(STRESS_DAYS),
      note: words.stress.calmNote,
    },
    highest === null
      ? { label: words.stress.highest, value: "–", note: words.stress.noFigure }
      : {
          label: words.stress.highest,
          value: String(highest.value),
          note: formats.formatDate(toLocalDate(highest.date)),
        },
  ];
}

export function stressMatrixOf(
  data: HeartTabData,
  wording: Wording,
): GarminMatrix {
  const words = wording.messages.studioHeartTabs;
  const [first, second, third] = STRESS_BANDS;
  return garminMatrixOf(
    {
      days: data.days,
      last: data.today,
      read: readStress,
      pending: { date: data.today, text: words.stress.leftOutToday },
      markOf: (value) => areaMarkOf(lowerIsBrighterLevel(value, STRESS_BANDS)),
      valueTextOf: (value) =>
        words.stress.dayValue(value, words.stress.levels[stressLevelOf(value)]),
      entries: [
        { marks: [areaMarkOf(4)], label: words.stress.matrixKey.atMost(first) },
        {
          marks: [areaMarkOf(3)],
          label: words.stress.matrixKey.between(first + 1, second),
        },
        {
          marks: [areaMarkOf(2)],
          label: words.stress.matrixKey.between(second + 1, third),
        },
        { marks: [areaMarkOf(1)], label: words.stress.matrixKey.above(third) },
        { marks: ["zero"], label: words.stress.noValue },
      ],
      words: {
        ...words.matrix,
        noValue: words.stress.noValue,
        legendLabel: words.stress.matrixKey.label,
      },
    },
    wording,
  );
}

export interface ComparedPair {
  readonly bars: readonly ComparedBar[];
  readonly summary: string;
  readonly empty: boolean;
}

export function weekdayStressOf(
  data: HeartTabData,
  wording: Wording,
): ComparedPair {
  const words = wording.messages.studioHeartTabs.stress;
  const readings = presentReadings(
    readingsOn(
      byDateOf(data.days),
      datesEndingOn(yesterdayOf(data), STRESS_COMPARED_DAYS),
      readStress,
    ),
  );
  const weekdays = readings.filter(({ date }) => !isWeekend(date));
  const weekends = readings.filter(({ date }) => isWeekend(date));
  const weekdayAverage = meanOf(weekdays.map(({ value }) => value));
  const weekendAverage = meanOf(weekends.map(({ value }) => value));
  if (weekdayAverage === null || weekendAverage === null) {
    return { bars: [], summary: words.noWeekdays, empty: true };
  }
  const weekdayValue = Math.round(weekdayAverage);
  const weekendValue = Math.round(weekendAverage);
  const calmer = weekdayValue <= weekendValue ? "weekdays" : "weekends";
  const bar = (
    key: "weekdays" | "weekends",
    label: string,
    value: number,
    count: number,
  ): ComparedBar => ({
    key,
    label,
    valueLabel: String(value),
    unit: words.ofHundred,
    note: words.daysNote(count),
    share: value / STRESS_MAXIMUM,
    mark: key === calmer ? areaMarkOf(4) : areaMarkOf(2),
  });
  return {
    bars: [
      bar("weekdays", words.weekdaysLabel, weekdayValue, weekdays.length),
      bar("weekends", words.weekendsLabel, weekendValue, weekends.length),
    ],
    summary: words.weekdaysSummary(String(weekdayValue), String(weekendValue)),
    empty: false,
  };
}
