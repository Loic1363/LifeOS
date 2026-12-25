import type { GarminDay } from "@lifeos/contracts";
import { addDays, isoWeekdayOf, toLocalDate } from "../../../../data";
import type { Wording } from "../../../../style";
import {
  SLEEP_SCALE,
  amountMarkOf,
  sleepLevelMarkOf,
  type DayMatrixProps,
  type LegendEntry,
  type MatrixDay,
  type MatrixMark,
  type SleepLevel,
} from "../../../../ui";
import { fewestWeeksStart } from "../tabs/tab-matrices";
import type { NightMark } from "./night-marks";
import {
  asleepSecondsOf,
  bedMinuteOf,
  clockTextOf,
  isLate,
  MINUTES_PER_HOUR,
  scoreOfNight,
  SECONDS_PER_HOUR,
  stageOfNight,
} from "./night-values";

export type SleepMatrix = "score" | "hours" | "deep" | "bedtime";

export type SleepMatrixFigures = Omit<DayMatrixProps, "emptyMessage">;

interface NightFigure {
  readonly mark: MatrixMark;
  readonly text: string;
  readonly number?: string | undefined;
  readonly detail?: string | undefined;
}

const A_MONDAY = "2026-01-05";
const DAYS_AFTER_MONDAY = [0, 1, 2, 3, 4, 5, 6] as const;
export const SCORE_BANDS = [60, 80, 90] as const;
export const HOUR_BANDS = [6, 7, 8] as const;
const BEDTIME_BANDS = [-MINUTES_PER_HOUR, 0, MINUTES_PER_HOUR] as const;
const LEVELS: readonly MatrixMark[] = [
  sleepLevelMarkOf(1),
  sleepLevelMarkOf(2),
  sleepLevelMarkOf(3),
  sleepLevelMarkOf(4),
];

export function levelIn(
  value: number,
  bands: readonly [number, number, number],
): SleepLevel {
  const [second, third, fourth] = bands;
  return value >= fourth ? 4 : value >= third ? 3 : value >= second ? 2 : 1;
}

export function scoreMarkOf(score: number | null): MatrixMark {
  return score === null
    ? "zero"
    : sleepLevelMarkOf(levelIn(score, SCORE_BANDS));
}

function figureReader(
  matrix: SleepMatrix,
  history: readonly GarminDay[],
  bedtime: string | null,
  { formats, messages }: Wording,
): (day: GarminDay) => NightFigure {
  const words = messages.studioSleepTabs;
  switch (matrix) {
    case "score":
      return (day) => {
        const score = scoreOfNight(day);
        return score === null
          ? { mark: scoreMarkOf(score), text: words.noScore }
          : {
              mark: scoreMarkOf(score),
              text: String(score),
              number: String(score),
            };
      };
    case "hours":
      return (day) => {
        const seconds = asleepSecondsOf(day) ?? 0;
        const hours = seconds / SECONDS_PER_HOUR;
        return {
          mark: sleepLevelMarkOf(levelIn(hours, HOUR_BANDS)),
          text: formats.formatDuration(seconds),
          number: formats.formatFigure(Math.round(hours)),
        };
      };
    case "deep": {
      const valueOf = stageOfNight("deep");
      const highest = Math.max(0, ...history.map((day) => valueOf(day) ?? 0));
      return (day) => {
        const seconds = valueOf(day);
        return seconds === null
          ? { mark: "zero", text: words.notRecorded }
          : {
              mark: amountMarkOf(seconds, highest, SLEEP_SCALE),
              text: formats.formatDuration(seconds),
            };
      };
    }
    case "bedtime":
      return (day) => {
        const from = bedMinuteOf(day);
        if (from === null) {
          return { mark: "zero", text: words.noTimes };
        }
        const text = clockTextOf(from);
        return {
          mark: sleepLevelMarkOf(levelIn(from, BEDTIME_BANDS)),
          text,
          detail: isLate(day, bedtime) ? words.schedule.late : undefined,
        };
      };
  }
}

function legendOf(
  matrix: SleepMatrix,
  { messages }: Wording,
): readonly LegendEntry[] {
  const words = messages.studioSleepTabs.matrix;
  const ends =
    matrix === "hours" || matrix === "deep"
      ? { before: words.shorter, label: words.longer }
      : matrix === "bedtime"
        ? { before: words.earlier, label: words.later }
        : { before: words.lower, label: words.higher };
  return [{ marks: LEVELS, ...ends }];
}

function titleOf(matrix: SleepMatrix, { messages }: Wording): string {
  const words = messages.studioSleepTabs;
  switch (matrix) {
    case "score":
      return words.lastNight.scoreEveryNight;
    case "hours":
      return words.duration.everyNight;
    case "deep":
      return words.stages.deepEveryNight;
    case "bedtime":
      return words.schedule.bedtimeEveryNight;
  }
}

function recordedFrom(history: readonly GarminDay[]): readonly GarminDay[] {
  const first = history.findIndex(({ sleep }) => sleep !== null);
  return first <= 0 ? history : history.slice(first);
}

function notRecordedBefore(
  first: string,
  last: string,
  { formats, messages }: Wording,
): readonly MatrixDay[] {
  const days: MatrixDay[] = [];
  for (let day = fewestWeeksStart(last); day < first; day = addDays(day, 1)) {
    const date = toLocalDate(day);
    days.push({
      key: day,
      title: formats.formatDate(date),
      month: formats.formatMonth(date),
      mark: "missing",
      valueText: messages.studioSleepTabs.notRecorded,
    });
  }
  return days;
}

const NO_MARKS: ReadonlyMap<string, NightMark> = new Map();

export function scoreKeyOf({ messages }: Wording): readonly LegendEntry[] {
  const words = messages.studioSleepTabs;
  const { levels } = words.lastNight.key;
  const [second, third, fourth] = SCORE_BANDS;
  return [
    { marks: [sleepLevelMarkOf(1)], label: levels.below(second) },
    {
      marks: [sleepLevelMarkOf(2)],
      label: levels.between(second, third - 1),
    },
    {
      marks: [sleepLevelMarkOf(3)],
      label: levels.between(third, fourth - 1),
    },
    { marks: [sleepLevelMarkOf(4)], label: levels.atLeast(fourth) },
    { marks: ["zero"], label: words.noScore },
    { marks: ["missing"], label: words.notRecorded },
  ];
}

export function hoursKeyOf({ messages }: Wording): readonly LegendEntry[] {
  const words = messages.studioSleepTabs;
  const levels = words.duration.hourLevels;
  const [second, third, fourth] = HOUR_BANDS;
  return [
    { marks: [sleepLevelMarkOf(1)], label: levels.below(second) },
    { marks: [sleepLevelMarkOf(2)], label: levels.between(second, third) },
    { marks: [sleepLevelMarkOf(3)], label: levels.between(third, fourth) },
    { marks: [sleepLevelMarkOf(4)], label: levels.atLeast(fourth) },
    { marks: ["missing"], label: words.notRecorded },
  ];
}

export function sleepMatrixOf(
  matrix: SleepMatrix,
  history: readonly GarminDay[],
  bedtime: string | null,
  details: ReadonlyMap<string, string>,
  wording: Wording,
  marks: ReadonlyMap<string, NightMark> = NO_MARKS,
): SleepMatrixFigures {
  const { formats, messages } = wording;
  const words = messages.studioSleepTabs;
  const shown = recordedFrom(history);
  const figureOf = figureReader(matrix, shown, bedtime, wording);
  const recorded: readonly MatrixDay[] = shown.map((day) => {
    const date = toLocalDate(day.date);
    const figure: NightFigure =
      day.sleep === null
        ? { mark: "missing", text: words.notRecorded }
        : figureOf(day);
    const extra = details.get(day.date);
    const mark = marks.get(day.date);
    const detail = [figure.detail, ...(mark?.reasons ?? []), extra].filter(
      (part): part is string => part !== undefined,
    );
    return {
      key: day.date,
      title: formats.formatDate(date),
      month: formats.formatMonth(date),
      mark: figure.mark,
      valueText: figure.text,
      detail: detail.length === 0 ? undefined : detail.join(" · "),
      number: figure.number,
      marker: mark?.marker,
    };
  });
  const first = recorded[0];
  const last = recorded.at(-1);
  const days =
    first === undefined || last === undefined
      ? recorded
      : [...notRecordedBefore(first.key, last.key, wording), ...recorded];
  const title = titleOf(matrix, wording);
  const byKey = new Map(shown.map((day) => [day.date, day]));
  return {
    days,
    firstRow: days[0] === undefined ? 0 : isoWeekdayOf(days[0].key) - 1,
    weekdays: DAYS_AFTER_MONDAY.map((each) =>
      formats.formatWeekday(toLocalDate(addDays(A_MONDAY, each))),
    ),
    legend: {
      label: title,
      entries: [
        ...legendOf(matrix, wording),
        ...(matrix === "score"
          ? [{ marks: ["zero"] as const, label: words.noScore }]
          : []),
        { marks: ["missing"], label: words.notRecorded },
      ],
    },
    titleFrom: () => title,
    summaryOf: (drawn) => {
      const nights = drawn.flatMap(({ key }) => {
        const day = byKey.get(key);
        return day === undefined ? [] : [day];
      });
      const from = drawn[0];
      const to = drawn.at(-1);
      const recordedNights = nights.filter(({ sleep }) => sleep !== null);
      return from === undefined || to === undefined
        ? words.noNight
        : words.matrix.summary(
            messages.studioSleep.period(
              drawn.length,
              formats.formatDayMonth(toLocalDate(from.key)),
              formats.formatDayMonth(toLocalDate(to.key)),
            ),
            recordedNights.length,
            drawn.length - recordedNights.length,
          );
    },
    inTabs: true,
    legendInOneRow: false,
    numbered: matrix === "score" || matrix === "hours",
  };
}
