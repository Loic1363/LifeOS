import {
  STATISTICS_PERIODS,
  type StatisticsInsightsResponse,
  type StatisticsPeriodDays,
} from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import type { Wording } from "../../style";

export type AskedPeriod = StatisticsPeriodDays | null;
export type PeriodSpan = "narrow" | "regular";
export type AnsweredPeriod = Pick<
  StatisticsInsightsResponse,
  "asked" | "days" | "from" | "to" | "start"
>;

export const SINCE_START = "start";

export interface PeriodOption {
  readonly value: string;
  readonly label: string;
}

export function askedPeriodOf(text: string | null): AskedPeriod {
  return STATISTICS_PERIODS.find((days) => String(days) === text) ?? null;
}

export function startText(
  { start, to }: Pick<AnsweredPeriod, "start" | "to">,
  wording: Wording,
): string {
  const { formatDayMonth, formatDayMonthYear } = wording.formats;
  const date = toLocalDate(start);
  return date.getFullYear() === toLocalDate(to).getFullYear()
    ? formatDayMonth(date)
    : formatDayMonthYear(date);
}

export function periodOptions(
  answer: AnsweredPeriod | undefined,
  span: PeriodSpan,
  wording: Wording,
): readonly PeriodOption[] {
  const words = wording.messages.statistics.period;
  return [
    ...STATISTICS_PERIODS.map((days) => ({
      value: String(days),
      label:
        span === "narrow"
          ? words.short(days)
          : wording.messages.statistics.days(days),
    })),
    {
      value: SINCE_START,
      label:
        answer === undefined
          ? words.sinceUnknownStart
          : words.optionSince(startText(answer, wording)),
    },
  ];
}

export function isCutAtStart({
  asked,
  days,
}: Pick<AnsweredPeriod, "asked" | "days">): boolean {
  return asked !== null && days < asked;
}

export function reachesStart({
  asked,
  days,
}: Pick<AnsweredPeriod, "asked" | "days">): boolean {
  return asked === null || days < asked;
}

export function datesText(
  { from, to }: Pick<AnsweredPeriod, "from" | "to">,
  wording: Wording,
): string {
  const { formatDayMonth, formatDayMonthYear } = wording.formats;
  const words = wording.messages.statistics.period;
  const first = toLocalDate(from);
  const last = toLocalDate(to);
  const firstText =
    first.getFullYear() === last.getFullYear()
      ? formatDayMonth(first)
      : formatDayMonthYear(first);
  return words.dates(firstText, formatDayMonthYear(last));
}

export function chartPeriodText(
  answer: AnsweredPeriod,
  wording: Wording,
): string {
  const words = wording.messages.statistics.period;
  const { asked, days } = answer;
  return isCutAtStart(answer)
    ? words.withDaysOf(datesText(answer, wording), days, asked ?? days)
    : words.withDays(datesText(answer, wording), days);
}

export function periodLine(answer: AnsweredPeriod, wording: Wording): string {
  const words = wording.messages.statistics.period;
  const dates = `${words.withDays(datesText(answer, wording), answer.days)}.`;
  return isCutAtStart(answer) ? `${dates} ${words.startsAtStart}` : dates;
}

export function periodInWords(
  answer: AnsweredPeriod,
  wording: Wording,
): string {
  const words = wording.messages.statistics.period;
  return reachesStart(answer)
    ? words.since(startText(answer, wording))
    : words.overLastDays(answer.days);
}
