import type { CalendarDateText, GarminDay } from "@lifeos/contracts";
import type { Wording } from "../../../../style";
import {
  clockScaleOf,
  type MatrixDay,
  type MiniDay,
  type MiniRange,
  type MiniStack,
  type MiniWeek,
  type NightSpan,
  type NightStage,
} from "../../../../ui";
import { lastDays } from "../../garmin-view";
import { weekAverageOf } from "./duration-figures";
import {
  bedMinuteOf,
  clockTextOf,
  isLate,
  spanOf,
  stageOfNight,
  stagesOfNight,
} from "./night-values";
import { sleepMatrixOf } from "./sleep-matrices";
import type { SleepTab, SleepTabData } from "./sleep-tabs";

const NO_VALUE = "–";
const DAYS_OF_A_WEEK = 7;
const NIGHTS_OF_STACKS = 30;
const NIGHTS_OF_RANGES = 7;
const NO_DETAILS: ReadonlyMap<string, string> = new Map();

export type SleepTabChart =
  | { readonly kind: "stages"; readonly stages: readonly NightStage[] }
  | { readonly kind: "matrix"; readonly weeks: readonly MiniWeek[] }
  | { readonly kind: "stacks"; readonly nights: readonly MiniStack[] }
  | {
      readonly kind: "ranges";
      readonly nights: readonly MiniRange[];
      readonly scale: NightSpan;
    };

export interface SleepTabSummary {
  readonly value: string;
  readonly unit: string;
  readonly chart: SleepTabChart;
}

export function miniWeeksOf(
  days: readonly MatrixDay[],
  firstRow: number,
  today: CalendarDateText,
): readonly MiniWeek[] {
  const outside = (key: string): MiniDay => ({
    key,
    mark: "outside",
    current: false,
  });
  const cells: MiniDay[] = [
    ...Array.from({ length: firstRow }, (_, index) =>
      outside(`before-${String(index)}`),
    ),
    ...days.map((day) => ({
      key: day.key,
      mark: day.mark,
      current: day.key === today,
    })),
  ];
  while (cells.length % DAYS_OF_A_WEEK !== 0) {
    cells.push(outside(`after-${String(cells.length)}`));
  }
  return Array.from({ length: cells.length / DAYS_OF_A_WEEK }, (_, week) => {
    const slice = cells.slice(
      week * DAYS_OF_A_WEEK,
      (week + 1) * DAYS_OF_A_WEEK,
    );
    return {
      key:
        slice.find(({ mark }) => mark !== "outside")?.key ??
        `week-${String(week)}`,
      days: slice,
    };
  });
}

export function miniRangesOf(
  nights: readonly GarminDay[],
  bedtime: string | null,
): { readonly nights: readonly MiniRange[]; readonly scale: NightSpan } {
  const shown = [...lastDays(nights, NIGHTS_OF_RANGES)].reverse();
  const ranges = shown.map((day) => ({
    key: day.date,
    span: spanOf(day),
    late: isLate(day, bedtime),
  }));
  const scale = clockScaleOf(ranges, 0, 1);
  return { nights: ranges, scale: { from: scale.from, to: scale.to } };
}

function todayOf(
  nights: readonly GarminDay[],
  today: CalendarDateText,
): GarminDay | undefined {
  return nights.find(({ date }) => date === today);
}

export function sleepTabSummaryOf(
  tab: SleepTab,
  { today, nights, history, goals }: SleepTabData,
  wording: Wording,
): SleepTabSummary {
  const { formats, messages } = wording;
  const units = messages.studioSleepTabs.tabUnits;
  const last = todayOf(nights, today);
  switch (tab) {
    case "last-night": {
      const seconds = last?.sleep?.totalSeconds ?? null;
      return {
        value: seconds === null ? NO_VALUE : formats.formatDuration(seconds),
        unit: "",
        chart: { kind: "stages", stages: stagesOfNight(last) },
      };
    }
    case "duration": {
      const average = weekAverageOf(nights);
      const matrix = sleepMatrixOf(
        "hours",
        history,
        goals.bedtime,
        NO_DETAILS,
        wording,
      );
      return {
        value:
          average === null ? NO_VALUE : formats.formatDuration(average.value),
        unit: average === null ? "" : units.average(average.count),
        chart: {
          kind: "matrix",
          weeks: miniWeeksOf(matrix.days, matrix.firstRow, today),
        },
      };
    }
    case "stages": {
      const deep = last === undefined ? null : stageOfNight("deep")(last);
      return {
        value: deep === null ? NO_VALUE : formats.formatDuration(deep),
        unit: deep === null ? "" : units.deep,
        chart: {
          kind: "stacks",
          nights: lastDays(history, NIGHTS_OF_STACKS).map((day) => ({
            key: day.date,
            stages: stagesOfNight(day),
          })),
        },
      };
    }
    case "schedule": {
      const from = last === undefined ? null : bedMinuteOf(last);
      return {
        value: from === null ? NO_VALUE : clockTextOf(from),
        unit: from === null ? "" : units.asleep,
        chart: { kind: "ranges", ...miniRangesOf(nights, goals.bedtime) },
      };
    }
  }
}
