import type { CalendarDateText, DaySummary } from "@lifeos/contracts";
import {
  addDays,
  isoWeekdayOf,
  monthStartOf,
  toLocalDate,
} from "../../../../data";
import type { Wording } from "../../../../style";
import type {
  BarRole,
  KeyFigureProps,
  MatrixDay,
  ZeroBar,
} from "../../../../ui";
import {
  dayNameOf,
  weekdayNamesOf,
  type GarminMatrix,
} from "../garmin-tabs/garmin-matrix";
import { datesEndingOn, meanOf } from "../garmin-tabs/garmin-tab-days";
import { fewestWeeksStart } from "../tabs/tab-matrices";
import {
  NO_VALUE,
  changeText,
  changeValue,
  kgText,
  tenthsOf,
} from "./body-figures";
import type { BodyTabData } from "./body-tabs";
import {
  datesBetween,
  firstWeighInOf,
  trendOn,
  weighInsOf,
  type WeighIns,
} from "./body-trend";

export const LEAST_PAIRS = 5;
export const WEEKDAY_DAYS = 84;
export const RUN_DAYS = 365;

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;

export interface PairGroup {
  readonly mean: number | null;
  readonly count: number;
}

export interface MorningPairs {
  readonly afterDrinks: PairGroup;
  readonly others: PairGroup;
  readonly enough: boolean;
}

function groupOf(changes: readonly number[]): PairGroup {
  return { mean: meanOf(changes), count: changes.length };
}

export function morningPairsOf(data: BodyTabData): MorningPairs {
  const weighIns = weighInsOf(data.weights);
  const byDate = new Map(data.days.map((day) => [day.date, day]));
  const after: number[] = [];
  const others: number[] = [];
  for (const day of data.days) {
    const previousDate = addDays(day.date, -1);
    const previous = byDate.get(previousDate);
    const morning = weighIns.get(day.date);
    const evening = weighIns.get(previousDate);
    if (
      previous === undefined ||
      !previous.logged ||
      morning === undefined ||
      evening === undefined ||
      day.date > data.today
    ) {
      continue;
    }
    (previous.alcoholicDrinks > 0 ? after : others).push(morning - evening);
  }
  const afterDrinks = groupOf(after);
  const otherMornings = groupOf(others);
  return {
    afterDrinks,
    others: otherMornings,
    enough:
      afterDrinks.count >= LEAST_PAIRS && otherMornings.count >= LEAST_PAIRS,
  };
}

export interface MorningFigure {
  readonly value: string;
  readonly line: string;
  readonly enough: boolean;
}

export function morningFigureOf(
  pairs: MorningPairs,
  wording: Wording,
): MorningFigure {
  const words = wording.messages.studioBodyTabs.patterns;
  const { afterDrinks, others } = pairs;
  if (!pairs.enough || afterDrinks.mean === null || others.mean === null) {
    return { value: NO_VALUE, line: words.notEnough, enough: false };
  }
  return {
    value: changeValue(afterDrinks.mean, wording),
    line: `${words.nextMorning} · ${words.others(changeText(others.mean, wording))}`,
    enough: true,
  };
}

export interface WeekdayDifference {
  readonly weekday: number;
  readonly mean: number | null;
  readonly count: number;
}

export function weekdayDifferencesOf(
  data: BodyTabData,
): readonly WeekdayDifference[] {
  const weighIns = weighInsOf(data.weights);
  const byWeekday = new Map<number, number[]>(
    WEEKDAYS.map((weekday) => [weekday, []]),
  );
  for (const date of datesEndingOn(data.today, WEEKDAY_DAYS)) {
    const kg = weighIns.get(date);
    const trend = trendOn(weighIns, date);
    if (kg !== undefined && trend !== null) {
      byWeekday.get(isoWeekdayOf(date))?.push(kg - trend);
    }
  }
  return WEEKDAYS.map((weekday) => {
    const values = byWeekday.get(weekday) ?? [];
    return { weekday, mean: meanOf(values), count: values.length };
  });
}

export function weekdayBarRoleOf(mean: number | null): BarRole {
  return mean !== null && tenthsOf(mean) < 0 ? "accent" : "neutral";
}

export function weekdayBarsOf(
  differences: readonly WeekdayDifference[],
  wording: Wording,
): readonly ZeroBar[] {
  const words = wording.messages.studioBodyTabs.patterns;
  const names = weekdayNamesOf(wording);
  return differences.map(({ weekday, mean, count }) => {
    const name = names[weekday - 1] ?? String(weekday);
    return {
      key: String(weekday),
      title: name,
      label: name,
      value: mean,
      valueLabel: mean === null ? "" : changeValue(tenthsOf(mean), wording),
      valueText:
        mean === null
          ? words.noWeekday
          : words.weekdayValue(changeText(mean, wording), count),
      role: weekdayBarRoleOf(mean),
    };
  });
}

export interface WeekdayExtremes {
  readonly lightest: WeekdayDifference;
  readonly heaviest: WeekdayDifference;
  readonly apart: number;
}

export function weekdayExtremesOf(
  differences: readonly WeekdayDifference[],
): WeekdayExtremes | null {
  const present = differences.filter(
    (difference): difference is WeekdayDifference & { mean: number } =>
      difference.mean !== null,
  );
  if (present.length < 2) {
    return null;
  }
  const lightest = present.reduce((best, item) =>
    item.mean < best.mean ? item : best,
  );
  const heaviest = present.reduce((best, item) =>
    item.mean > best.mean ? item : best,
  );
  return { lightest, heaviest, apart: heaviest.mean - lightest.mean };
}

export interface WeighInRun {
  readonly days: number;
  readonly last: CalendarDateText;
}

export function longestRunOf(
  weighIns: WeighIns,
  today: CalendarDateText,
): WeighInRun | null {
  let best: WeighInRun | null = null;
  let length = 0;
  for (const date of datesEndingOn(today, RUN_DAYS)) {
    length = weighIns.has(date) ? length + 1 : 0;
    if (length > 0 && (best === null || length >= best.days)) {
      best = { days: length, last: date };
    }
  }
  return best;
}

function inFullWeekday(weekday: number, { formats }: Wording): string {
  const monday = "2026-01-05";
  return formats.formatCapitalized(
    formats.formatWeekdayInFull(toLocalDate(addDays(monday, weekday - 1))),
  );
}

export function patternFiguresOf(
  data: BodyTabData,
  differences: readonly WeekdayDifference[],
  wording: Wording,
): readonly KeyFigureProps[] {
  const { formats, messages } = wording;
  const words = messages.studioBodyTabs.patterns;
  const extremes = weekdayExtremesOf(differences);
  const run = longestRunOf(weighInsOf(data.weights), data.today);
  const extremeFigure = (
    label: string,
    pick: (found: WeekdayExtremes) => WeekdayDifference,
  ): KeyFigureProps => {
    if (extremes === null) {
      return { label, value: NO_VALUE, note: words.noWeekdays };
    }
    const chosen = pick(extremes);
    return {
      label,
      value: inFullWeekday(chosen.weekday, wording),
      note: words.versusTrend(changeText(chosen.mean ?? 0, wording)),
    };
  };
  return [
    extremeFigure(words.lightest, (found) => found.lightest),
    {
      ...extremeFigure(words.heaviest, (found) => found.heaviest),
      ...(extremes === null
        ? {}
        : {
            note: `${words.versusTrend(changeText(extremes.heaviest.mean ?? 0, wording))} · ${words.apart(kgText(extremes.apart, wording))}`,
          }),
    },
    run === null
      ? { label: words.longestRun, value: NO_VALUE, note: words.noRun }
      : {
          label: words.longestRun,
          value: formats.formatFigure(run.days),
          unit: words.runUnit(run.days),
          note: formats.formatCapitalized(
            formats.formatFullMonthYear(toLocalDate(run.last)),
          ),
        },
  ];
}

function afterDrinkingDay(
  date: CalendarDateText,
  byDate: ReadonlyMap<CalendarDateText, DaySummary>,
): boolean {
  const previous = byDate.get(addDays(date, -1));
  return previous !== undefined && previous.alcoholicDrinks > 0;
}

export function weighInMatrixOf(
  data: BodyTabData,
  wording: Wording,
): GarminMatrix {
  const { formats, messages } = wording;
  const words = messages.studioBodyTabs.patterns.matrix;
  const weighIns = weighInsOf(data.weights);
  const byDate = new Map(data.days.map((day) => [day.date, day]));
  const first = firstWeighInOf(weighIns);
  const fewest = fewestWeeksStart(data.today);
  const start = first === null || first > fewest ? fewest : first;
  const days: MatrixDay[] = datesBetween(start, data.today).map((key) => {
    const date = toLocalDate(key);
    const common = {
      key,
      title: formats.formatDate(date),
      month: formats.formatMonth(date),
    };
    const kg = weighIns.get(key);
    if (first === null || key < first) {
      return { ...common, mark: "missing", valueText: words.notRecorded };
    }
    if (kg === undefined) {
      return { ...common, mark: "zero", valueText: words.noValue };
    }
    const after = afterDrinkingDay(key, byDate);
    return {
      ...common,
      mark: after ? "weigh-in-after-drinks" : "weigh-in",
      valueText: kgText(kg, wording),
      detail: after ? words.afterDrinksDetail : undefined,
    };
  });
  return {
    days,
    firstRow: isoWeekdayOf(start) - 1,
    weekdays: weekdayNamesOf(wording),
    legend: {
      label: words.legendLabel,
      entries: [
        { marks: ["weigh-in"], label: words.weighed },
        { marks: ["weigh-in-after-drinks"], label: words.afterDrinks },
        { marks: ["zero"], label: words.noValue },
      ],
    },
    titleFrom: (shown) =>
      shown === undefined
        ? words.everyDay
        : words.everyDaySince(dayNameOf(shown.key, data.today, wording)),
    summaryOf: (shown) => {
      const from = shown[0];
      const to = shown.at(-1);
      return from === undefined || to === undefined
        ? words.noDays
        : words.summary(
            shown.filter(
              ({ mark }) =>
                mark === "weigh-in" || mark === "weigh-in-after-drinks",
            ).length,
            dayNameOf(from.key, data.today, wording),
            dayNameOf(to.key, data.today, wording),
          );
    },
  };
}

export function monthWeighInsOf(data: BodyTabData): {
  readonly weighed: number;
  readonly days: number;
} {
  const weighIns = weighInsOf(data.weights);
  const dates = datesBetween(monthStartOf(data.today), data.today);
  return {
    weighed: dates.filter((date) => weighIns.has(date)).length,
    days: dates.length,
  };
}

export function patternCountsOf(
  data: BodyTabData,
  pairs: MorningPairs,
  wording: Wording,
): readonly KeyFigureProps[] {
  const { formats, messages } = wording;
  const words = messages.studioBodyTabs.patterns;
  const month = monthWeighInsOf(data);
  return [
    {
      label: words.thisMonth,
      value: formats.formatFigure(month.weighed),
      note: words.ofDays(month.days),
    },
    {
      label: words.pairs,
      value: formats.formatFigure(pairs.afterDrinks.count + pairs.others.count),
      note: words.pairsNote(pairs.afterDrinks.count, pairs.others.count),
    },
  ];
}
