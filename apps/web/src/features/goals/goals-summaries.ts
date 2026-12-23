import { toLocalDate } from "../../data";
import type { Wording } from "../../style";
import { toGoalsInput, type GoalsDraft } from "./goals-draft";

export interface GoalSummaries {
  readonly alcohol: string;
  readonly running: string;
  readonly gym: string;
  readonly sleep: string;
  readonly learning: string;
  readonly social: string;
  readonly plan: string;
  readonly weeklyChange: string;
}

const SEPARATOR = " · ";
const DATE_TEXT = /^\d{4}-\d{2}-\d{2}$/;

function planSummary(
  startWeightKg: number | null,
  targetWeightKg: number | null,
  targetDate: string | null,
  { messages, formats }: Wording,
): string {
  const { formatMonthYear, formatWeightPath } = formats;
  if (startWeightKg === null || targetWeightKg === null) {
    return targetWeightKg === null
      ? messages.common.notSet
      : messages.goals.target(formatWeightPath([targetWeightKg]));
  }
  const path = formatWeightPath([startWeightKg, targetWeightKg]);
  return targetDate !== null && DATE_TEXT.test(targetDate)
    ? messages.goals.by(path, formatMonthYear(toLocalDate(targetDate)))
    : path;
}

function alcoholSummary(
  drinkLimit: number | null,
  alcoholFreeDays: number | null,
  { messages, formats }: Wording,
): string {
  const { alcoholFree, max, noMax } = messages.goals;
  const freeDays =
    alcoholFreeDays === null ? [] : [alcoholFree(alcoholFreeDays)];
  return [
    drinkLimit === null ? noMax : max(formats.formatDrinks(drinkLimit)),
    ...freeDays,
  ].join(SEPARATOR);
}

function sleepSummary(
  minutes: number | null,
  bedtime: string | null,
  { messages, formats }: Wording,
): string {
  const parts = [
    ...(minutes === null
      ? []
      : [messages.goals.aNight(formats.formatDuration(minutes * 60))]),
    ...(bedtime === null ? [] : [messages.goals.asleepBy(bedtime)]),
  ];
  return parts.length === 0 ? messages.common.notSet : parts.join(SEPARATOR);
}

function learningSummary(
  episodes: number | null,
  englishHours: number | null,
  pages: number | null,
  senses: number | null,
  { messages, formats }: Wording,
): string {
  const { formatWeeklyEnglishGoal, formatWeeklyTarget } = formats;
  const parts = [
    ...(episodes === null
      ? []
      : [formatWeeklyTarget("englishEpisodes", episodes)]),
    ...(englishHours === null ? [] : [formatWeeklyEnglishGoal(englishHours)]),
    ...(pages === null ? [] : [formatWeeklyTarget("reading", pages)]),
    ...(senses === null ? [] : [formatWeeklyTarget("vocabulary", senses)]),
  ];
  return parts.length === 0 ? messages.common.notSet : parts.join(SEPARATOR);
}

export function goalSummaries(
  draft: GoalsDraft,
  wording: Wording,
): GoalSummaries {
  const { messages, formats } = wording;
  const { notSet } = messages.common;
  const goals = toGoalsInput(draft);
  const runningKm = goals.weeklyRunningKm ?? null;
  const weeklyChangeKg = goals.weeklyWeightChangeKg ?? null;
  const weeklyOutings = goals.weeklyOutings ?? null;
  const weeklyGymSessions = goals.weeklyGymSessions ?? null;
  return {
    alcohol: alcoholSummary(
      goals.weeklyDrinkLimit ?? null,
      goals.weeklyAlcoholFreeDays ?? null,
      wording,
    ),
    running:
      runningKm === null
        ? notSet
        : messages.goals.perWeek(formats.formatKilometres(runningKm)),
    gym:
      weeklyGymSessions === null
        ? notSet
        : formats.formatWeeklyTarget("gym", weeklyGymSessions),
    sleep: sleepSummary(
      goals.nightlySleepMinutes ?? null,
      goals.bedtime ?? null,
      wording,
    ),
    learning: learningSummary(
      goals.weeklyEnglishEpisodes ?? null,
      goals.weeklyEnglishHours ?? null,
      goals.weeklyPagesRead ?? null,
      goals.weeklyNewSenses ?? null,
      wording,
    ),
    social:
      weeklyOutings === null
        ? notSet
        : formats.formatWeeklyTarget("outings", weeklyOutings),
    plan: planSummary(
      goals.planStartWeightKg ?? null,
      goals.targetWeightKg ?? null,
      goals.targetWeightDate ?? null,
      wording,
    ),
    weeklyChange:
      weeklyChangeKg === null
        ? notSet
        : formats.formatWeeklyWeightChange(weeklyChangeKg),
  };
}
