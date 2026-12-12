import type {
  CalendarDateText,
  GymWeek,
  PlanOccurrence,
  PlanPeriod,
  RunningWeek,
} from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import {
  formatDate,
  formatKilometres,
  formatPlanAmount,
  formatPlanPercent,
  formatPlanProgress,
  formatSessions,
} from "../../style";
import { stateLabelOf } from "../plans/occurrence-view";
import {
  SEPARATOR,
  areaOf,
  openAreaAction,
  periodEndChip,
  withChip,
  withContext,
  type DayLine,
  type DayLineChip,
} from "./day-list-model";
import {
  occurrenceAction,
  occurrenceKey,
  routineAreaOf,
} from "./day-list-plans";

export const TO_WATCH_MARK = "To watch";
export const GOAL_REACHED = "Goal reached";
export const GYM_THIS_WEEK = "Gym this week";
export const RUNNING_THIS_WEEK = "Running this week";
export const GYM_WEEK_KEY = "gym-week";
export const RUNNING_WEEK_KEY = "running-week";

export interface GoalSources {
  readonly today: CalendarDateText;
  readonly onToday: boolean;
  readonly goalOccurrences: readonly PlanOccurrence[];
  readonly timesPeriods?: readonly PlanPeriod[];
  readonly foldedTimes?: readonly PlanOccurrence[];
  readonly gymWeek: GymWeek | undefined;
  readonly runningWeek: RunningWeek | undefined;
  readonly weeklyRunningKm: number | null;
}

export interface GoalLines {
  readonly todo: readonly DayLine[];
  readonly watch: readonly DayLine[];
  readonly done: readonly DayLine[];
}

interface WatchedGoal {
  readonly periodEnd: CalendarDateText;
  readonly line: DayLine;
}

const TENTHS = 10;
const METRES_PER_KILOMETRE = 1000;

function toTenths(value: number): number {
  return Math.round(value * TENTHS) / TENTHS;
}

function toGo(amount: string): string {
  return `${amount} to go`;
}

function endsOn(periodEnd: CalendarDateText): string {
  return `ends ${formatDate(toLocalDate(periodEnd))}`;
}

function capitalised(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

function watchedContext(
  progress: string | null,
  periodEnd: CalendarDateText,
  endChip: DayLineChip | undefined,
): string | undefined {
  if (endChip !== undefined) {
    return progress ?? undefined;
  }
  return progress === null
    ? capitalised(endsOn(periodEnd))
    : `${progress}${SEPARATOR}${endsOn(periodEnd)}`;
}

function fractionOf(amount: number, target: number): number {
  return target <= 0 ? 1 : amount / target;
}

function holdsToday(
  period: { readonly from: CalendarDateText; readonly to: CalendarDateText },
  today: CalendarDateText,
): boolean {
  return period.from <= today && today <= period.to;
}

function sessionsText(sessions: number): string {
  return `${String(sessions)} ${sessions === 1 ? "session" : "sessions"}`;
}

function watchedGymWeek(week: GymWeek, today: CalendarDateText): WatchedGoal {
  const endChip = periodEndChip(today, week.to);
  const sessions = formatSessions(week.sessions, week.target);
  return {
    periodEnd: week.to,
    line: {
      key: GYM_WEEK_KEY,
      mark: "watch",
      markLabel: TO_WATCH_MARK,
      name: GYM_THIS_WEEK,
      ...areaOf("gym"),
      value: toGo(sessionsText(week.target - week.sessions)),
      ...withChip(endChip),
      progress: {
        fraction: fractionOf(week.sessions, week.target),
        text: sessions,
      },
      ...withContext(watchedContext(sessions, week.to, endChip)),
      action: openAreaAction("gym"),
    },
  };
}

function reachedGymWeek(week: GymWeek): DayLine {
  return {
    key: GYM_WEEK_KEY,
    mark: "done",
    markLabel: GOAL_REACHED,
    name: GYM_THIS_WEEK,
    ...areaOf("gym"),
    value: formatSessions(week.sessions, week.target),
    chip: { text: GOAL_REACHED, tone: "ok" },
    context: capitalised(endsOn(week.to)),
    action: openAreaAction("gym"),
  };
}

function watchedRunningWeek(
  week: RunningWeek,
  goalKm: number | null,
  today: CalendarDateText,
): readonly WatchedGoal[] {
  if (goalKm === null || goalKm <= 0) {
    return [];
  }
  const kilometres = toTenths(week.distanceM / METRES_PER_KILOMETRE);
  if (kilometres >= goalKm) {
    return [];
  }
  const endChip = periodEndChip(today, week.to);
  const missing = toGo(formatKilometres(toTenths(goalKm - kilometres)));
  return [
    {
      periodEnd: week.to,
      line: {
        key: RUNNING_WEEK_KEY,
        mark: "watch",
        markLabel: TO_WATCH_MARK,
        name: RUNNING_THIS_WEEK,
        ...areaOf("activity"),
        value: missing,
        ...withChip(endChip),
        progress: { fraction: fractionOf(kilometres, goalKm), text: missing },
        ...withContext(watchedContext(null, week.to, endChip)),
        action: openAreaAction("activity"),
      },
    },
  ];
}

type GoalOccurrence = PlanOccurrence & {
  readonly goal: NonNullable<PlanOccurrence["goal"]>;
};

function hasGoal(occurrence: PlanOccurrence): occurrence is GoalOccurrence {
  return occurrence.goal !== null;
}

function isReached({ goal }: GoalOccurrence): boolean {
  return goal.amount >= goal.target;
}

function isOpen(occurrence: PlanOccurrence): boolean {
  return occurrence.state === "planned" || occurrence.state === "postponed";
}

function goalLine(
  occurrence: GoalOccurrence,
  today: CalendarDateText,
): Pick<DayLine, "key" | "name" | "area" | "areaLabel" | "action"> {
  return {
    key: occurrenceKey(occurrence),
    name: occurrence.title,
    ...routineAreaOf(occurrence.category),
    ...occurrenceAction(occurrence, today),
  };
}

export function reachedDayOf(
  period: PlanPeriod,
  today: CalendarDateText,
): CalendarDateText | null {
  if (period.reachedOn !== null) {
    return period.reachedOn;
  }
  return period.standing === "open" &&
    period.target > 0 &&
    period.amount >= period.target
    ? today
    : null;
}

export const MISSED_PERIOD = "Missed";
export const DECLINED_PERIOD = "Declined";

function timesLine(
  period: PlanPeriod,
  today: CalendarDateText,
  actedOn: PlanOccurrence | null = period.toActOn,
): Pick<DayLine, "key" | "name" | "area" | "areaLabel" | "action"> {
  return {
    key: `period-${String(period.planId)}@${period.to}`,
    name: period.title,
    ...routineAreaOf(period.category),
    ...(actedOn === null ? {} : occurrenceAction(actedOn, today)),
  };
}

function timesProgress(period: PlanPeriod): string {
  return formatPlanProgress(period.amount, period.target, period.unit);
}

function watchedTimes(
  period: PlanPeriod,
  today: CalendarDateText,
): WatchedGoal {
  const endChip = periodEndChip(today, period.to);
  const progress = timesProgress(period);
  const left = period.target - period.amount - period.declined - period.missed;
  return {
    periodEnd: period.to,
    line: {
      ...timesLine(period, today),
      mark: "watch",
      markLabel: TO_WATCH_MARK,
      value: toGo(formatPlanAmount(left, period.unit)),
      ...withChip(endChip),
      progress: {
        fraction: fractionOf(period.amount, period.target),
        text: progress,
      },
      ...withContext(watchedContext(progress, period.to, endChip)),
    },
  };
}

function keptTimes(
  period: PlanPeriod,
  today: CalendarDateText,
  folded: PlanOccurrence | undefined,
): DayLine {
  const complete = period.amount >= period.target;
  return {
    ...timesLine(period, today, folded ?? period.toActOn),
    mark: "done",
    markLabel: complete ? GOAL_REACHED : timesProgress(period),
    value: timesProgress(period),
    ...withChip(complete ? { text: GOAL_REACHED, tone: "ok" } : undefined),
    context: capitalised(endsOn(period.to)),
  };
}

function leftTimes(
  period: PlanPeriod,
  today: CalendarDateText,
  folded: PlanOccurrence | undefined,
): DayLine {
  const missed = period.standing === "missed";
  return {
    ...timesLine(period, today, folded ?? period.toActOn),
    mark: missed ? "missed" : "declined",
    markLabel: missed ? MISSED_PERIOD : DECLINED_PERIOD,
    value: timesProgress(period),
    ...(missed ? { flagged: true } : {}),
    context: missed ? MISSED_PERIOD : DECLINED_PERIOD,
  };
}

function progressOf({ goal }: GoalOccurrence): string {
  return formatPlanProgress(goal.amount, goal.target, goal.unit);
}

function watchedPlanGoal(
  occurrence: GoalOccurrence,
  today: CalendarDateText,
): WatchedGoal {
  const { goal } = occurrence;
  const missing = toTenths(goal.target - goal.amount);
  const endChip = periodEndChip(today, occurrence.windowEnd);
  const progress = progressOf(occurrence);
  return {
    periodEnd: occurrence.windowEnd,
    line: {
      ...goalLine(occurrence, today),
      mark: "watch",
      markLabel: TO_WATCH_MARK,
      value: toGo(formatPlanAmount(missing, goal.unit)),
      ...withChip(endChip),
      progress: {
        fraction: fractionOf(goal.amount, goal.target),
        text: progress,
      },
      ...withContext(watchedContext(progress, occurrence.windowEnd, endChip)),
    },
  };
}

function settledPlanGoal(
  occurrence: GoalOccurrence,
  today: CalendarDateText,
): DayLine {
  const open = isOpen(occurrence);
  return {
    ...goalLine(occurrence, today),
    mark: open ? "done" : occurrence.state,
    markLabel: open ? GOAL_REACHED : stateLabelOf(occurrence),
    value: progressOf(occurrence),
    ...withChip(
      occurrence.state === "declined"
        ? undefined
        : { text: formatPlanPercent(occurrence.goal.percent), tone: "ok" },
    ),
    context: open
      ? capitalised(endsOn(occurrence.windowEnd))
      : stateLabelOf(occurrence),
  };
}

function leftPlanGoal(
  occurrence: GoalOccurrence,
  today: CalendarDateText,
): DayLine {
  return {
    ...goalLine(occurrence, today),
    mark: occurrence.state,
    markLabel: stateLabelOf(occurrence),
    value: progressOf(occurrence),
    ...(occurrence.state === "missed" ? { flagged: true } : {}),
    context: stateLabelOf(occurrence),
  };
}

function isSettled(occurrence: GoalOccurrence): boolean {
  return !isOpen(occurrence) && occurrence.state !== "missed";
}

function byPeriodEnd(left: WatchedGoal, right: WatchedGoal): number {
  return left.periodEnd.localeCompare(right.periodEnd);
}

export function goalLines(sources: GoalSources): GoalLines {
  const { today, onToday } = sources;
  const planGoals = sources.goalOccurrences
    .filter(hasGoal)
    .sort((left, right) => left.title.localeCompare(right.title, "en"));
  const settled = planGoals.filter(
    (occurrence) => isSettled(occurrence) || isReached(occurrence),
  );
  const unreached = planGoals.filter(
    (occurrence) => !settled.includes(occurrence),
  );
  const watchedPlans = unreached.filter(
    (occurrence) => onToday && isOpen(occurrence),
  );
  const gymWeek =
    onToday &&
    sources.gymWeek !== undefined &&
    holdsToday(sources.gymWeek, today)
      ? sources.gymWeek
      : undefined;
  const runningWeek =
    onToday &&
    sources.runningWeek !== undefined &&
    holdsToday(sources.runningWeek, today)
      ? sources.runningWeek
      : undefined;
  const gymReached =
    gymWeek !== undefined && gymWeek.sessions >= gymWeek.target;
  const times = [...(sources.timesPeriods ?? [])].sort((left, right) =>
    left.title.localeCompare(right.title, "en"),
  );
  const foldedOf = (period: PlanPeriod): PlanOccurrence | undefined =>
    [...(sources.foldedTimes ?? [])]
      .reverse()
      .find((time) => time.planId === period.planId);
  const openTimes = times.filter(
    (period) => onToday && period.standing === "open",
  );
  const watched: readonly WatchedGoal[] = [
    ...(gymWeek === undefined || gymReached
      ? []
      : [watchedGymWeek(gymWeek, today)]),
    ...openTimes.map((period) => watchedTimes(period, today)),
    ...(runningWeek === undefined
      ? []
      : watchedRunningWeek(runningWeek, sources.weeklyRunningKm, today)),
    ...watchedPlans.map((occurrence) => watchedPlanGoal(occurrence, today)),
  ];
  return {
    todo: [
      ...unreached
        .filter((occurrence) => !watchedPlans.includes(occurrence))
        .map((occurrence) => leftPlanGoal(occurrence, today)),
      ...times
        .filter((period) => period.standing === "missed")
        .map((period) => leftTimes(period, today, foldedOf(period))),
    ],
    watch: [...watched].sort(byPeriodEnd).map(({ line }) => line),
    done: [
      ...(gymWeek !== undefined && gymReached ? [reachedGymWeek(gymWeek)] : []),
      ...settled.map((occurrence) => settledPlanGoal(occurrence, today)),
      ...times
        .filter((period) => period.standing === "done")
        .map((period) => keptTimes(period, today, foldedOf(period))),
      ...times
        .filter((period) => period.standing === "declined")
        .map((period) => leftTimes(period, today, foldedOf(period))),
    ],
  };
}
