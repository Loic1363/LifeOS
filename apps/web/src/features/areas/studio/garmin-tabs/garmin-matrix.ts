import type { CalendarDateText, GarminDay } from "@lifeos/contracts";
import { addDays, isoWeekdayOf, toLocalDate } from "../../../../data";
import type { Wording } from "../../../../style";
import type {
  LegendEntry,
  MarkLegendProps,
  MatrixDay,
  MatrixMark,
} from "../../../../ui";
import { fewestWeeksStart } from "../tabs/tab-matrices";
import { byDateOf, type DayReader } from "./garmin-tab-days";

const A_MONDAY = "2026-01-05";
const DAYS_AFTER_MONDAY = [0, 1, 2, 3, 4, 5, 6] as const;

export interface GarminMatrixWords {
  readonly everyDay: string;
  readonly everyDaySince: (day: string) => string;
  readonly noValue: string;
  readonly notRecorded: string;
  readonly summary: (count: number, from: string, to: string) => string;
  readonly noDays: string;
  readonly legendLabel: string;
}

export interface GarminMatrixInput {
  readonly days: readonly GarminDay[];
  readonly last: CalendarDateText;
  readonly read: DayReader;
  readonly markOf: (value: number) => MatrixMark;
  readonly valueTextOf: (value: number, day: GarminDay) => string;
  readonly detailOf?: ((day: GarminDay) => string | undefined) | undefined;
  readonly entries: readonly LegendEntry[];
  readonly words: GarminMatrixWords;
  readonly pending?:
    { readonly date: CalendarDateText; readonly text: string } | undefined;
}

export interface GarminMatrix {
  readonly days: readonly MatrixDay[];
  readonly firstRow: number;
  readonly weekdays: readonly string[];
  readonly legend: MarkLegendProps;
  readonly titleFrom: (first: MatrixDay | undefined) => string;
  readonly summaryOf: (days: readonly MatrixDay[]) => string;
}

export function dayNameOf(
  date: CalendarDateText,
  today: CalendarDateText,
  { formats }: Wording,
): string {
  const local = toLocalDate(date);
  const day = `${formats.formatDayOfMonth(local)} ${formats.formatMonthInFull(local)}`;
  return date.slice(0, 4) === today.slice(0, 4)
    ? day
    : `${day} ${String(local.getFullYear())}`;
}

export function weekdayNamesOf({ formats }: Wording): readonly string[] {
  return DAYS_AFTER_MONDAY.map((offset) =>
    formats.formatWeekday(toLocalDate(addDays(A_MONDAY, offset))),
  );
}

function firstRecorded(
  days: readonly GarminDay[],
  last: CalendarDateText,
  read: DayReader,
): CalendarDateText | null {
  const recorded = days
    .filter((day) => day.date <= last && read(day) !== null)
    .map((day) => day.date)
    .sort();
  return recorded[0] ?? null;
}

export function garminMatrixOf(
  {
    days,
    last,
    read,
    markOf,
    valueTextOf,
    detailOf,
    entries,
    words,
    pending,
  }: GarminMatrixInput,
  wording: Wording,
): GarminMatrix {
  const { formats } = wording;
  const byDate = byDateOf(days);
  const first = firstRecorded(days, last, read);
  const fewest = fewestWeeksStart(last);
  const start = first === null || first > fewest ? fewest : first;
  const matrixDays: MatrixDay[] = [];
  for (let key = start; key <= last; key = addDays(key, 1)) {
    const date = toLocalDate(key);
    const day = byDate.get(key);
    const value = day === undefined ? null : read(day);
    const common = {
      key,
      title: formats.formatDate(date),
      month: formats.formatMonth(date),
    };
    if (pending?.date === key) {
      matrixDays.push({ ...common, mark: "zero", valueText: pending.text });
    } else if (first === null || key < first) {
      matrixDays.push({
        ...common,
        mark: "missing",
        valueText: words.notRecorded,
      });
    } else if (day === undefined || value === null) {
      matrixDays.push({ ...common, mark: "zero", valueText: words.noValue });
    } else {
      matrixDays.push({
        ...common,
        mark: markOf(value),
        valueText: valueTextOf(value, day),
        detail: detailOf?.(day),
      });
    }
  }
  return {
    days: matrixDays,
    firstRow: isoWeekdayOf(start) - 1,
    weekdays: weekdayNamesOf(wording),
    legend: { label: words.legendLabel, entries },
    titleFrom: (shown) =>
      shown === undefined
        ? words.everyDay
        : words.everyDaySince(dayNameOf(shown.key, last, wording)),
    summaryOf: (shown) => {
      const from = shown[0];
      const to = shown.at(-1);
      return from === undefined || to === undefined
        ? words.noDays
        : words.summary(
            shown.filter(({ mark }) => mark !== "zero" && mark !== "missing")
              .length,
            dayNameOf(from.key, last, wording),
            dayNameOf(to.key, last, wording),
          );
    },
  };
}
