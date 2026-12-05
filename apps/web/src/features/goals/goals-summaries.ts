import { toLocalDate } from "../../data";
import {
  daysParts,
  formatDrinks,
  formatKilometres,
  formatMonthYear,
  formatWeeklyEnglishGoal,
  formatWeeklyTarget,
  formatWeeklyWeightChange,
  formatWeightPath,
} from "../../style";
import { toGoalsInput, type GoalsDraft } from "./goals-draft";

export interface GoalSummaries {
  readonly alcohol: string;
  readonly running: string;
  readonly gym: string;
  readonly learning: string;
  readonly social: string;
  readonly plan: string;
  readonly weeklyChange: string;
}

const NOT_SET = "Not set";
const SEPARATOR = " · ";
const NO_MAX_SET = "No max set";
const DATE_TEXT = /^\d{4}-\d{2}-\d{2}$/;

function planSummary(
  startWeightKg: number | null,
  targetWeightKg: number | null,
  targetDate: string | null,
): string {
  if (startWeightKg === null || targetWeightKg === null) {
    return targetWeightKg === null
      ? NOT_SET
      : `Target ${formatWeightPath([targetWeightKg])}`;
  }
  const path = formatWeightPath([startWeightKg, targetWeightKg]);
  return targetDate !== null && DATE_TEXT.test(targetDate)
    ? `${path} by ${formatMonthYear(toLocalDate(targetDate))}`
    : path;
}

function alcoholSummary(
  drinkLimit: number | null,
  alcoholFreeDays: number | null,
): string {
  const freeDays =
    alcoholFreeDays === null
      ? []
      : [
          `${String(alcoholFreeDays)} alcohol-free ${daysParts(alcoholFreeDays).unit}`,
        ];
  return [
    drinkLimit === null ? NO_MAX_SET : `${formatDrinks(drinkLimit)} max`,
    ...freeDays,
  ].join(" · ");
}

function learningSummary(
  episodes: number | null,
  englishHours: number | null,
  pages: number | null,
  senses: number | null,
): string {
  const parts = [
    ...(episodes === null
      ? []
      : [formatWeeklyTarget("englishEpisodes", episodes)]),
    ...(englishHours === null ? [] : [formatWeeklyEnglishGoal(englishHours)]),
    ...(pages === null ? [] : [formatWeeklyTarget("reading", pages)]),
    ...(senses === null ? [] : [formatWeeklyTarget("vocabulary", senses)]),
  ];
  return parts.length === 0 ? NOT_SET : parts.join(SEPARATOR);
}

export function goalSummaries(draft: GoalsDraft): GoalSummaries {
  const goals = toGoalsInput(draft);
  const runningKm = goals.weeklyRunningKm ?? null;
  const weeklyChangeKg = goals.weeklyWeightChangeKg ?? null;
  const weeklyOutings = goals.weeklyOutings ?? null;
  const weeklyGymSessions = goals.weeklyGymSessions ?? null;
  return {
    alcohol: alcoholSummary(
      goals.weeklyDrinkLimit ?? null,
      goals.weeklyAlcoholFreeDays ?? null,
    ),
    running:
      runningKm === null ? NOT_SET : `${formatKilometres(runningKm)} a week`,
    gym:
      weeklyGymSessions === null
        ? NOT_SET
        : formatWeeklyTarget("gym", weeklyGymSessions),
    learning: learningSummary(
      goals.weeklyEnglishEpisodes ?? null,
      goals.weeklyEnglishHours ?? null,
      goals.weeklyPagesRead ?? null,
      goals.weeklyNewSenses ?? null,
    ),
    social:
      weeklyOutings === null
        ? NOT_SET
        : formatWeeklyTarget("outings", weeklyOutings),
    plan: planSummary(
      goals.planStartWeightKg ?? null,
      goals.targetWeightKg ?? null,
      goals.targetWeightDate ?? null,
    ),
    weeklyChange:
      weeklyChangeKg === null
        ? NOT_SET
        : formatWeeklyWeightChange(weeklyChangeKg),
  };
}
