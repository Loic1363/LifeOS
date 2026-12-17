import {
  STATISTICS_PERIODS,
  type StatisticsInsightsResponse,
  type StatisticsPeriodDays,
} from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import { formatDayMonth, formatDayMonthYear } from "../../style";

export type AskedPeriod = StatisticsPeriodDays | null;
export type PeriodSpan = "narrow" | "regular";
export type AnsweredPeriod = Pick<
  StatisticsInsightsResponse,
  "asked" | "days" | "from" | "to" | "start"
>;

export const SINCE_START = "start";
export const PERIOD_STARTS_AT_START = "The period starts at your start date.";

const SINCE_UNKNOWN_START = "Since the start";

export interface PeriodOption {
  readonly value: string;
  readonly label: string;
}

export function askedPeriodOf(text: string | null): AskedPeriod {
  return STATISTICS_PERIODS.find((days) => String(days) === text) ?? null;
}

export function daysText(days: number): string {
  return `${String(days)} ${days === 1 ? "day" : "days"}`;
}

export function startText({
  start,
  to,
}: Pick<AnsweredPeriod, "start" | "to">): string {
  const date = toLocalDate(start);
  return date.getFullYear() === toLocalDate(to).getFullYear()
    ? formatDayMonth(date)
    : formatDayMonthYear(date);
}

export function periodOptions(
  answer: AnsweredPeriod | undefined,
  span: PeriodSpan,
): readonly PeriodOption[] {
  return [
    ...STATISTICS_PERIODS.map((days) => ({
      value: String(days),
      label: span === "narrow" ? `${String(days)} d` : daysText(days),
    })),
    {
      value: SINCE_START,
      label:
        answer === undefined
          ? SINCE_UNKNOWN_START
          : `Since ${startText(answer)}`,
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

function datesText({ from, to }: Pick<AnsweredPeriod, "from" | "to">): string {
  const first = toLocalDate(from);
  const last = toLocalDate(to);
  const firstText =
    first.getFullYear() === last.getFullYear()
      ? formatDayMonth(first)
      : formatDayMonthYear(first);
  return `${firstText} to ${formatDayMonthYear(last)}`;
}

export function chartPeriodText(answer: AnsweredPeriod): string {
  const { asked, days } = answer;
  return isCutAtStart(answer)
    ? `${datesText(answer)}, ${String(days)} of ${String(asked)} days`
    : `${datesText(answer)}, ${daysText(days)}`;
}

export function periodLine(answer: AnsweredPeriod): string {
  const dates = `${datesText(answer)}, ${daysText(answer.days)}.`;
  return isCutAtStart(answer) ? `${dates} ${PERIOD_STARTS_AT_START}` : dates;
}

export function periodInWords(answer: AnsweredPeriod): string {
  return reachesStart(answer)
    ? `since ${startText(answer)}`
    : `over the last ${daysText(answer.days)}`;
}
