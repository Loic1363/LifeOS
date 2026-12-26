import { addDays, toLocalDate } from "../../../../data";
import type { Wording } from "../../../../style";
import {
  areaMarkOf,
  type ComparedBar,
  type KeyFigureProps,
  type RangeColumn,
} from "../../../../ui";
import {
  garminMatrixOf,
  type GarminMatrix,
} from "../garmin-tabs/garmin-matrix";
import {
  averageBefore,
  byDateOf,
  datesEndingOn,
  higherIsBrighterLevel,
  meanOf,
  presentReadings,
  readHigh,
  readLow,
  readingsOn,
  type QuartileBands,
} from "../garmin-tabs/garmin-tab-days";
import type { HeartTabData } from "./heart-tabs";
import type { ComparedPair } from "./stress-view";

export const BATTERY_DAYS = 30;
export const AFTER_RUN_DAYS = 90;
export const LEAST_MORNINGS = 5;
export const FULL_CHARGE = 90;
export const BATTERY_MAXIMUM = 100;
export const BATTERY_BANDS: QuartileBands = [72, 82, 92];
const LABEL_EVERY = 7;

export interface BatteryDay {
  readonly high: number | null;
  readonly low: number | null;
}

export function batteryOn(data: HeartTabData, date: string): BatteryDay {
  const day = byDateOf(data.days).get(date);
  return {
    high: day?.bodyBatteryHighest ?? null,
    low: day?.bodyBatteryLowest ?? null,
  };
}

export interface BatteryCounter {
  readonly value: string;
  readonly share: number | null;
  readonly reading: string;
  readonly line: string;
}

export function batteryCounterOf(
  data: HeartTabData,
  wording: Wording,
): BatteryCounter {
  const words = wording.messages.studioHeartTabs.bodyBattery;
  const today = batteryOn(data, data.today);
  const yesterday = batteryOn(data, addDays(data.today, -1));
  return {
    value: today.high === null ? "–" : String(today.high),
    share: today.high === null ? null : today.high / BATTERY_MAXIMUM,
    reading: today.high === null ? words.noToday : words.charge(today.high),
    line:
      yesterday.high === null || yesterday.low === null
        ? words.noYesterday
        : words.yesterday(yesterday.high, yesterday.low),
  };
}

export interface BatteryRanges {
  readonly columns: readonly RangeColumn[];
  readonly summary: string;
  readonly empty: boolean;
}

export function batteryRangesOf(
  data: HeartTabData,
  wording: Wording,
): BatteryRanges {
  const { formats, messages } = wording;
  const words = messages.studioHeartTabs.bodyBattery;
  const byDate = byDateOf(data.days);
  const dates = datesEndingOn(data.today, BATTERY_DAYS);
  const columns = dates.map((date, index): RangeColumn => {
    const day = byDate.get(date);
    const high = day?.bodyBatteryHighest ?? null;
    const low = day?.bodyBatteryLowest ?? null;
    const local = toLocalDate(date);
    return {
      key: date,
      title: formats.formatDate(local),
      low,
      high,
      mark:
        high !== null && high >= FULL_CHARGE ? areaMarkOf(4) : areaMarkOf(2),
      valueText:
        high === null || low === null
          ? words.noValue
          : words.rangeValue(low, high),
      label:
        (dates.length - 1 - index) % LABEL_EVERY === 0
          ? formats.formatDayOfMonth(local)
          : undefined,
    };
  });
  const recorded = columns.filter(
    ({ low, high }) => low !== null && high !== null,
  );
  const low = meanOf(recorded.map(({ low: value }) => value ?? 0));
  const high = meanOf(recorded.map(({ high: value }) => value ?? 0));
  return {
    columns,
    summary:
      low === null || high === null
        ? words.noRanges
        : words.rangesSummary(
            recorded.length,
            String(Math.round(low)),
            String(Math.round(high)),
          ),
    empty: recorded.length === 0,
  };
}

export function batteryFiguresOf(
  data: HeartTabData,
  wording: Wording,
): readonly KeyFigureProps[] {
  const words = wording.messages.studioHeartTabs;
  const high = averageBefore(data.days, data.today, readHigh);
  const low = averageBefore(data.days, data.today, readLow);
  const full = presentReadings(
    readingsOn(
      byDateOf(data.days),
      datesEndingOn(data.today, BATTERY_DAYS),
      readHigh,
    ),
  ).filter(({ value }) => value >= FULL_CHARGE).length;
  const averageFigure = (
    label: string,
    average: { readonly value: number } | null,
  ): KeyFigureProps =>
    average === null
      ? { label, value: "–", note: words.noAverage }
      : { label, value: String(Math.round(average.value)) };
  return [
    averageFigure(words.bodyBattery.averageHigh, high),
    averageFigure(words.bodyBattery.averageLow, low),
    {
      label: words.bodyBattery.full,
      value: String(full),
      unit: words.bodyBattery.fullUnit(full),
      note: words.bodyBattery.fullNote,
    },
  ];
}

export function batteryMatrixOf(
  data: HeartTabData,
  wording: Wording,
): GarminMatrix {
  const words = wording.messages.studioHeartTabs;
  const keyWords = words.bodyBattery.matrixKey;
  const [second, third, fourth] = BATTERY_BANDS;
  const byDate = byDateOf(data.days);
  return garminMatrixOf(
    {
      days: data.days,
      last: data.today,
      read: readHigh,
      markOf: (value) =>
        areaMarkOf(higherIsBrighterLevel(value, BATTERY_BANDS)),
      valueTextOf: (value, day) =>
        words.bodyBattery.highValue(
          value,
          byDate.get(day.date)?.bodyBatteryLowest ?? null,
        ),
      entries: [
        { marks: [areaMarkOf(1)], label: keyWords.below(second) },
        { marks: [areaMarkOf(2)], label: keyWords.between(second, third - 1) },
        { marks: [areaMarkOf(3)], label: keyWords.between(third, fourth - 1) },
        { marks: [areaMarkOf(4)], label: keyWords.atLeast(fourth) },
        { marks: ["zero"], label: words.bodyBattery.noValue },
      ],
      words: {
        ...words.matrix,
        noValue: words.bodyBattery.noValue,
        legendLabel: keyWords.label,
      },
    },
    wording,
  );
}

export interface MorningGroups {
  readonly afterRun: readonly number[];
  readonly other: readonly number[];
}

export function morningGroupsOf(data: HeartTabData): MorningGroups {
  const byDate = byDateOf(data.days);
  const afterRun: number[] = [];
  const other: number[] = [];
  for (const date of datesEndingOn(data.today, AFTER_RUN_DAYS)) {
    const high = byDate.get(date)?.bodyBatteryHighest ?? null;
    const before = byDate.get(addDays(date, -1));
    if (high === null || before === undefined) {
      continue;
    }
    if (before.running.runs > 0) {
      afterRun.push(high);
    } else {
      other.push(high);
    }
  }
  return { afterRun, other };
}

export function afterRunOf(data: HeartTabData, wording: Wording): ComparedPair {
  const words = wording.messages.studioHeartTabs.bodyBattery;
  const { afterRun, other } = morningGroupsOf(data);
  const after = meanOf(afterRun);
  const rest = meanOf(other);
  if (
    afterRun.length < LEAST_MORNINGS ||
    other.length < LEAST_MORNINGS ||
    after === null ||
    rest === null
  ) {
    return { bars: [], summary: words.notEnough, empty: true };
  }
  const afterValue = Math.round(after);
  const otherValue = Math.round(rest);
  const higher = afterValue >= otherValue ? "after" : "other";
  const bar = (
    key: "after" | "other",
    label: string,
    value: number,
    count: number,
  ): ComparedBar => ({
    key,
    label,
    valueLabel: String(value),
    unit: "",
    note: words.mornings(count),
    share: value / BATTERY_MAXIMUM,
    mark: key === higher ? areaMarkOf(4) : areaMarkOf(2),
  });
  return {
    bars: [
      bar("after", words.afterRunLabel, afterValue, afterRun.length),
      bar("other", words.otherLabel, otherValue, other.length),
    ],
    summary: words.afterRunSummary(String(afterValue), String(otherValue)),
    empty: false,
  };
}
