import type { SocialOutings, SocialResponse } from "@lifeos/contracts";
import {
  addDays,
  daysBetween,
  isoWeekdayOf,
  toLocalDate,
} from "../../../../data";
import { MINUS_SIGN, type Wording } from "../../../../style";
import type {
  KeyFigureProps,
  ListedOuting,
  MarkLegendProps,
  MatrixDay,
  MatrixMark,
  RoundedBar,
} from "../../../../ui";

export const LEAST_WEEKS_SHOWN = 12;
export const MOST_AVATARS_OF_AN_OUTING = 4;

const A_MONDAY = "2026-01-05";
const DAYS_AFTER_MONDAY = [0, 1, 2, 3, 4, 5, 6] as const;
const PERCENT = 100;

export function signedCount(value: number): string {
  if (value > 0) {
    return `+${String(value)}`;
  }
  return value < 0 ? `${MINUS_SIGN}${String(-value)}` : "0";
}

export function dayMarkOf(count: number): MatrixMark {
  if (count <= 0) {
    return "zero";
  }
  return count === 1 ? "social-two" : "social-four";
}

export interface OutingsMatrix {
  readonly days: readonly MatrixDay[];
  readonly firstRow: number;
  readonly weekdays: readonly string[];
  readonly legend: MarkLegendProps;
  readonly titleFrom: (first: MatrixDay | undefined) => string;
  readonly summaryOf: (days: readonly MatrixDay[]) => string;
}

export function outingsMatrixOf(
  social: SocialResponse,
  { formats, messages }: Wording,
): OutingsMatrix {
  const words = messages.studioSocialTabs.outings;
  const { from, days } = social.outings.matrix;
  const byDate = new Map(days.map((day) => [day.date, day]));
  const length = daysBetween(from, social.date) + 1;
  const name = (text: string): string => {
    const date = toLocalDate(text);
    const day = `${formats.formatDayOfMonth(date)} ${formats.formatMonthInFull(date)}`;
    return text.slice(0, 4) === social.date.slice(0, 4)
      ? day
      : `${day} ${String(date.getFullYear())}`;
  };
  const matrixDays = Array.from({ length }, (_, index): MatrixDay => {
    const key = addDays(from, index);
    const date = toLocalDate(key);
    const day = byDate.get(key);
    const count = day?.count ?? 0;
    return {
      key,
      title: formats.formatDate(date),
      month: formats.formatMonth(date),
      mark: dayMarkOf(count),
      valueText: count === 0 ? words.noOuting : words.dayOutings(count),
      detail: day === undefined ? undefined : day.descriptions.join(" · "),
      number: count >= 2 ? String(count) : undefined,
    };
  });
  return {
    days: matrixDays,
    firstRow: isoWeekdayOf(from) - 1,
    weekdays: DAYS_AFTER_MONDAY.map((offset) =>
      formats.formatWeekday(toLocalDate(addDays(A_MONDAY, offset))),
    ),
    legend: {
      label: words.matrixKey.label,
      entries: [
        { marks: ["zero"], label: words.matrixKey.none },
        { marks: ["social-two"], label: words.matrixKey.one },
        { marks: ["social-four"], label: words.matrixKey.more },
      ],
    },
    titleFrom: (first) =>
      first === undefined
        ? words.everyDay
        : words.everyDaySince(name(first.key)),
    summaryOf: (shown) => {
      const first = shown[0];
      const last = shown.at(-1);
      if (first === undefined || last === undefined) {
        return words.noLatest;
      }
      const total = shown.reduce(
        (sum, day) => sum + (byDate.get(day.key)?.count ?? 0),
        0,
      );
      return words.matrixSummary(
        shown.length,
        name(first.key),
        name(last.key),
        total,
      );
    },
  };
}

function weekdayName(weekday: number, { formats }: Wording): string {
  return formats.formatCapitalized(
    formats.formatWeekdayInFull(toLocalDate(addDays(A_MONDAY, weekday - 1))),
  );
}

export function outingsFiguresOf(
  outings: SocialOutings,
  wording: Wording,
): readonly KeyFigureProps[] {
  const { formats, messages } = wording;
  const words = messages.studioSocialTabs.outings;
  const { month, weeklyAverage, busiestWeekday } = outings;
  const earlierMonthName = formats.formatMonthInFull(
    toLocalDate(month.earlierMonth),
  );
  return [
    {
      label: words.thisMonth,
      value: String(month.count),
      unit: words.outingsUnit(month.count),
      note:
        month.earlierCount === null
          ? words.notCounted(formats.formatCapitalized(earlierMonthName))
          : words.versusMonth(
              signedCount(month.count - month.earlierCount),
              earlierMonthName,
              month.earlierDays,
            ),
    },
    weeklyAverage.average === null
      ? { label: words.perWeek(0), value: "–", note: words.noAverage }
      : {
          label: words.perWeek(weeklyAverage.weeks),
          value: formats.formatOneDecimal(weeklyAverage.average),
          unit: words.average,
        },
    busiestWeekday === null
      ? { label: words.busiest, value: "–", note: words.noBusiest }
      : {
          label: words.busiest,
          value: weekdayName(busiestWeekday.weekday, wording),
          note: words.busiestShare(
            formats.formatShare(Math.round(busiestWeekday.share * PERCENT)),
          ),
        },
  ];
}

export interface WeekBars {
  readonly bars: readonly RoundedBar[];
  readonly scaleTop: number;
  readonly summary: string;
}

export function outingWeekBarsOf(
  social: SocialResponse,
  { formats, messages }: Wording,
): WeekBars {
  const words = messages.studioSocialTabs.outings;
  const goal = social.weeklyGoal;
  const { weeks } = social.outings;
  const bars = weeks.map((week): RoundedBar => {
    const label = formats.formatWeekNumber(week.week);
    return {
      key: week.week,
      title: `${label} · ${formats.formatDayMonth(toLocalDate(week.monday))}`,
      value: week.count,
      mark: week.count >= goal ? "social-four" : "social-two",
      valueLabel: String(week.count),
      label,
      shortLabel: String(Number(week.week.slice(week.week.indexOf("W") + 1))),
      strong: week.current,
      valueText: words.weekValue(week.count, goal, week.current),
      progress: week.current,
    };
  });
  const highest = Math.max(0, ...weeks.map(({ count }) => count));
  return {
    bars,
    scaleTop: Math.max(goal + 1, highest),
    summary: words.perWeekSummary(
      weeks.length,
      weeks.reduce((sum, { count }) => sum + count, 0),
    ),
  };
}

export function latestOutingsOf(
  social: SocialResponse,
  { formats, messages }: Wording,
): readonly ListedOuting[] {
  const words = messages.studioSocialTabs.outings;
  return social.outings.latest.map((outing, index) => ({
    key: `${outing.date}-${String(index)}`,
    dateText: formats.formatDate(toLocalDate(outing.date)),
    description: outing.description,
    people: outing.people,
    peopleText:
      outing.people.length === 0
        ? words.withNobody
        : formats.formatListed(outing.people.map(({ name }) => name)),
  }));
}
