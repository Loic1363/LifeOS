import {
  BEST_SLEEP_NIGHTS,
  type CalendarDateText,
  type NextThreshold,
  type RecordsResponse,
  type WeightPlanResponse,
} from "@lifeos/contracts";
import { daysBetween, toLocalDate } from "../../data";
import {
  formatDate,
  formatDayMonthYear,
  formatDays,
  formatDistance,
  formatWeight,
} from "../../style";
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
const TO_GO = "to go";

function countOf(count: number, singular: string): string {
  return `${String(count)} ${count === 1 ? singular : `${singular}s`}`;
}

export function paceEstimate(days: number): string {
  if (days < DAYS_SHOWN_AS_DAYS) {
    return `about ${countOf(days, "day")} at your pace`;
  }
  const weeks = Math.round(days / DAYS_PER_WEEK);
  return weeks < WEEKS_SHOWN_AS_WEEKS
    ? `about ${countOf(weeks, "week")} at your pace`
    : `about ${countOf(Math.round(days / DAYS_PER_MONTH), "month")} at your pace`;
}

function estimateOf(
  threshold: NextThreshold,
  today: CalendarDateText | undefined,
): readonly string[] {
  if (threshold.estimatedDate === null || today === undefined) {
    return [];
  }
  const days = daysBetween(today, threshold.estimatedDate);
  return days > 0 ? [paceEstimate(days)] : [];
}

export function nextMilestone(
  plan: WeightPlanResponse | undefined,
  today: CalendarDateText | undefined,
): Milestone | undefined {
  const threshold = plan?.nextThreshold ?? null;
  if (plan === undefined || threshold === null) {
    return undefined;
  }
  const weight = formatWeight(threshold.thresholdKg);
  const reached = threshold.remainingKg === 0;
  const toGo = reached
    ? `At ${weight}`
    : `${formatWeight(threshold.remainingKg)} ${TO_GO}`;
  const [estimate] = estimateOf(threshold, today);
  return {
    marker: "body",
    title:
      threshold.thresholdKg === plan.journey.targetWeightKg
        ? `Target ${weight}`
        : `Under ${weight}`,
    fraction: threshold.progress,
    valueText: toGo,
    detail: [toGo, ...estimateOf(threshold, today)].join(" · "),
    remaining: {
      ...(reached
        ? { text: toGo }
        : { figure: formatWeight(threshold.remainingKg), text: TO_GO }),
      ...(estimate === undefined ? {} : { estimate }),
    },
  };
}

export function recordDate(
  date: CalendarDateText,
  today: CalendarDateText | undefined,
): string {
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
): readonly HighlightItem[] {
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
            title: "Longest run",
            value: formatDistance(longestRun.distanceM),
            detail: recordDate(longestRun.date, today),
          },
        ]),
    ...(bestSleep === null
      ? []
      : [
          {
            key: "best-sleep",
            marker: "sleep" as const,
            title: `Best sleep score in ${String(BEST_SLEEP_NIGHTS)} nights`,
            value: String(bestSleep.score),
            detail: recordDate(bestSleep.date, today),
          },
        ]),
    ...(longestStreak === null
      ? []
      : [
          {
            key: "longest-streak",
            marker: "neutral" as const,
            title: "Longest logging streak",
            value: formatDays(longestStreak.days),
          },
        ]),
  ];
}

export function milestoneCard(sources: MilestoneSources): MilestoneCardProps {
  const milestone = nextMilestone(sources.plan, sources.today);
  return {
    label: "Next milestone",
    ...(milestone === undefined ? {} : { milestone }),
    highlightsLabel: "Records",
    highlights: recordHighlights(sources.records, sources.today),
    empty:
      sources.plan === undefined || sources.records === undefined
        ? NO_VALUE
        : "No milestone or record yet",
  };
}
