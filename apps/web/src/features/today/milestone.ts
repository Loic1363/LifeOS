import {
  BEST_SLEEP_NIGHTS,
  type CalendarDateText,
  type NextThreshold,
  type RecordsResponse,
  type WeightPlanResponse,
} from "@lifeos/contracts";
import { daysBetween, toLocalDate } from "../../data";
import type { Wording } from "../../style";
import type { HighlightItem, Milestone, MilestoneCardProps } from "../../ui";
import { NO_VALUE } from "./day-kpis";

export interface MilestoneSources {
  readonly plan: WeightPlanResponse | undefined;
  readonly records: RecordsResponse | undefined;
  readonly today: CalendarDateText | undefined;
}

const DAYS_SHOWN_AS_DAYS = 14;
const WEEKS_SHOWN_AS_WEEKS = 9;
const DAYS_PER_WEEK = 7;
const DAYS_PER_MONTH = 30.44;
const YEAR_LENGTH = "YYYY".length;
export function paceEstimate(days: number, wording: Wording): string {
  const { formatDays, formatMonths, formatWeeks } = wording.formats;
  const words = wording.messages.today.milestone;
  if (days < DAYS_SHOWN_AS_DAYS) {
    return words.atYourPace(formatDays(days));
  }
  const weeks = Math.round(days / DAYS_PER_WEEK);
  return weeks < WEEKS_SHOWN_AS_WEEKS
    ? words.atYourPace(formatWeeks(weeks))
    : words.atYourPace(formatMonths(Math.round(days / DAYS_PER_MONTH)));
}

function estimateOf(
  threshold: NextThreshold,
  today: CalendarDateText | undefined,
  wording: Wording,
): readonly string[] {
  if (threshold.estimatedDate === null || today === undefined) {
    return [];
  }
  const days = daysBetween(today, threshold.estimatedDate);
  return days > 0 ? [paceEstimate(days, wording)] : [];
}

export function nextMilestone(
  plan: WeightPlanResponse | undefined,
  today: CalendarDateText | undefined,
  wording: Wording,
): Milestone | undefined {
  const { formatWeight } = wording.formats;
  const words = wording.messages.today.milestone;
  const threshold = plan?.nextThreshold ?? null;
  if (plan === undefined || threshold === null) {
    return undefined;
  }
  const weight = formatWeight(threshold.thresholdKg);
  const reached = threshold.remainingKg === 0;
  const toGo = reached
    ? words.at(weight)
    : `${formatWeight(threshold.remainingKg)} ${words.toGo(threshold.remainingKg)}`;
  const [estimate] = estimateOf(threshold, today, wording);
  return {
    marker: "body",
    title:
      threshold.thresholdKg === plan.journey.targetWeightKg
        ? words.target(weight)
        : words.under(weight),
    fraction: threshold.progress,
    valueText: toGo,
    detail: [toGo, ...estimateOf(threshold, today, wording)].join(" · "),
    remaining: {
      ...(reached
        ? { text: toGo }
        : {
            figure: formatWeight(threshold.remainingKg),
            text: words.toGo(threshold.remainingKg),
          }),
      ...(estimate === undefined ? {} : { estimate }),
    },
  };
}

export function recordDate(
  date: CalendarDateText,
  today: CalendarDateText | undefined,
  wording: Wording,
): string {
  const { formatDate, formatDayMonthYear } = wording.formats;
  const sameYear =
    today === undefined ||
    today.slice(0, YEAR_LENGTH) === date.slice(0, YEAR_LENGTH);
  return sameYear
    ? formatDate(toLocalDate(date))
    : formatDayMonthYear(toLocalDate(date));
}

export function recordHighlights(
  records: RecordsResponse | undefined,
  today: CalendarDateText | undefined,
  wording: Wording,
): readonly HighlightItem[] {
  const { formatDays, formatDistance } = wording.formats;
  const words = wording.messages.today.milestone;
  if (records === undefined) {
    return [];
  }
  const { longestRun, bestSleep, longestStreak } = records;
  return [
    ...(longestRun === null
      ? []
      : [
          {
            key: "longest-run",
            marker: "activity" as const,
            title: words.longestRun,
            value: formatDistance(longestRun.distanceM),
            detail: recordDate(longestRun.date, today, wording),
          },
        ]),
    ...(bestSleep === null
      ? []
      : [
          {
            key: "best-sleep",
            marker: "sleep" as const,
            title: words.bestSleep(BEST_SLEEP_NIGHTS),
            value: String(bestSleep.score),
            detail: recordDate(bestSleep.date, today, wording),
          },
        ]),
    ...(longestStreak === null
      ? []
      : [
          {
            key: "longest-streak",
            marker: "neutral" as const,
            title: words.longestStreak,
            value: formatDays(longestStreak.days),
          },
        ]),
  ];
}

export function milestoneCard(
  sources: MilestoneSources,
  wording: Wording,
): MilestoneCardProps {
  const words = wording.messages.today.milestone;
  const milestone = nextMilestone(sources.plan, sources.today, wording);
  return {
    label: words.title,
    ...(milestone === undefined ? {} : { milestone }),
    highlightsLabel: words.records,
    highlights: recordHighlights(sources.records, sources.today, wording),
    empty:
      sources.plan === undefined || sources.records === undefined
        ? NO_VALUE
        : words.none,
  };
}
