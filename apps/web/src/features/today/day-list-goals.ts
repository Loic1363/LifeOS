import type {
  CalendarDateText,
  GymWeek,
  PlanOccurrence,
  PlanPeriod,
  RunningWeek,
} from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import { formatCapitalized, type Wording } from "../../style";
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

function endsOn(periodEnd: CalendarDateText, wording: Wording): string {
  const { formatDate } = wording.formats;
  const words = wording.messages.today.list;
  return words.endsOn(formatDate(toLocalDate(periodEnd)));
}

function watchedContext(
  progress: string | null,
  periodEnd: CalendarDateText,
  endChip: DayLineChip | undefined,
  wording: Wording,
): string | undefined {
  if (endChip !== undefined) {
    return progress ?? undefined;
  }
  return progress === null
    ? formatCapitalized(endsOn(periodEnd, wording))
    : `${progress}${SEPARATOR}${endsOn(periodEnd, wording)}`;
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

function watchedGymWeek(
  week: GymWeek,
  today: CalendarDateText,
  wording: Wording,
): WatchedGoal {
  const { formatCount, formatToGo, formatSessions } = wording.formats;
  const words = wording.messages.today.list;
  const endChip = periodEndChip(today, week.to, wording);
  const sessions = formatSessions(week.sessions, week.target);
  return {
    periodEnd: week.to,
    line: {
      key: GYM_WEEK_KEY,
      mark: "watch",
      markLabel: words.toWatch,
      name: words.gymThisWeek,
      ...areaOf("gym", wording),
      value: formatToGo(
        formatCount(
          week.target - week.sessions,
          wording.messages.formats.nouns.session,
        ),
      ),
      ...withChip(endChip),
      progress: {
        fraction: fractionOf(week.sessions, week.target),
        text: sessions,
      },
      ...withContext(watchedContext(sessions, week.to, endChip, wording)),
      action: openAreaAction("gym", wording),
    },
  };
}

function reachedGymWeek(week: GymWeek, wording: Wording): DayLine {
  const { formatSessions } = wording.formats;
  const words = wording.messages.today.list;
  return {
    key: GYM_WEEK_KEY,
    mark: "done",
    markLabel: words.goalReached,
    name: words.gymThisWeek,
    ...areaOf("gym", wording),
    value: formatSessions(week.sessions, week.target),
    chip: { text: words.goalReached, tone: "ok" },
    context: formatCapitalized(endsOn(week.to, wording)),
    action: openAreaAction("gym", wording),
  };
}

function watchedRunningWeek(
  week: RunningWeek,
  goalKm: number | null,
  today: CalendarDateText,
  wording: Wording,
): readonly WatchedGoal[] {
  const { formatToGo, formatKilometres } = wording.formats;
  const words = wording.messages.today.list;
  if (goalKm === null || goalKm <= 0) {
    return [];
  }
  const kilometres = toTenths(week.distanceM / METRES_PER_KILOMETRE);
  if (kilometres >= goalKm) {
    return [];
  }
  const endChip = periodEndChip(today, week.to, wording);
  const missing = formatToGo(formatKilometres(toTenths(goalKm - kilometres)));
  return [
    {
      periodEnd: week.to,
      line: {
        key: RUNNING_WEEK_KEY,
        mark: "watch",
        markLabel: words.toWatch,
        name: words.runningThisWeek,
        ...areaOf("activity", wording),
        value: missing,
        ...withChip(endChip),
        progress: { fraction: fractionOf(kilometres, goalKm), text: missing },
        ...withContext(watchedContext(null, week.to, endChip, wording)),
        action: openAreaAction("activity", wording),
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
  wording: Wording,
): Pick<DayLine, "key" | "name" | "area" | "areaLabel" | "action"> {
  return {
    key: occurrenceKey(occurrence),
    name: occurrence.title,
    ...routineAreaOf(occurrence.category, wording),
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

function timesLine(
  period: PlanPeriod,
  today: CalendarDateText,
  actedOn: PlanOccurrence | null,
  wording: Wording,
): Pick<DayLine, "key" | "name" | "area" | "areaLabel" | "action"> {
  return {
    key: `period-${String(period.planId)}@${period.to}`,
    name: period.title,
    ...routineAreaOf(period.category, wording),
    ...(actedOn === null ? {} : occurrenceAction(actedOn, today)),
  };
}

function timesProgress(period: PlanPeriod, wording: Wording): string {
  const { formatPlanProgress } = wording.formats;
  return formatPlanProgress(period.amount, period.target, period.unit);
}

function watchedTimes(
  period: PlanPeriod,
  today: CalendarDateText,
  wording: Wording,
): WatchedGoal {
  const { formatToGo, formatPlanAmount } = wording.formats;
  const words = wording.messages.today.list;
  const endChip = periodEndChip(today, period.to, wording);
  const progress = timesProgress(period, wording);
  const left = period.target - period.amount - period.declined - period.missed;
  return {
    periodEnd: period.to,
    line: {
      ...timesLine(period, today, period.toActOn, wording),
      mark: "watch",
      markLabel: words.toWatch,
      value: formatToGo(formatPlanAmount(left, period.unit)),
      ...withChip(endChip),
      progress: {
        fraction: fractionOf(period.amount, period.target),
        text: progress,
      },
      ...withContext(watchedContext(progress, period.to, endChip, wording)),
    },
  };
}

function keptTimes(
  period: PlanPeriod,
  today: CalendarDateText,
  folded: PlanOccurrence | undefined,
  wording: Wording,
): DayLine {
  const words = wording.messages.today.list;
  const complete = period.amount >= period.target;
  return {
    ...timesLine(period, today, folded ?? period.toActOn, wording),
    mark: "done",
    markLabel: complete ? words.goalReached : timesProgress(period, wording),
    value: timesProgress(period, wording),
    ...withChip(complete ? { text: words.goalReached, tone: "ok" } : undefined),
    context: formatCapitalized(endsOn(period.to, wording)),
  };
}

function leftTimes(
  period: PlanPeriod,
  today: CalendarDateText,
  folded: PlanOccurrence | undefined,
  wording: Wording,
): DayLine {
  const words = wording.messages.today.list;
  const missed = period.standing === "missed";
  return {
    ...timesLine(period, today, folded ?? period.toActOn, wording),
    mark: missed ? "missed" : "declined",
    markLabel: missed ? words.missed : words.declined,
    value: timesProgress(period, wording),
    ...(missed ? { flagged: true } : {}),
    context: missed ? words.missed : words.declined,
  };
}

function progressOf({ goal }: GoalOccurrence, wording: Wording): string {
  const { formatPlanProgress } = wording.formats;
  return formatPlanProgress(goal.amount, goal.target, goal.unit);
}

function watchedPlanGoal(
  occurrence: GoalOccurrence,
  today: CalendarDateText,
  wording: Wording,
): WatchedGoal {
  const { formatToGo, formatPlanAmount } = wording.formats;
  const words = wording.messages.today.list;
  const { goal } = occurrence;
  const missing = toTenths(goal.target - goal.amount);
  const endChip = periodEndChip(today, occurrence.windowEnd, wording);
  const progress = progressOf(occurrence, wording);
  return {
    periodEnd: occurrence.windowEnd,
    line: {
      ...goalLine(occurrence, today, wording),
      mark: "watch",
      markLabel: words.toWatch,
      value: formatToGo(formatPlanAmount(missing, goal.unit)),
      ...withChip(endChip),
      progress: {
        fraction: fractionOf(goal.amount, goal.target),
        text: progress,
      },
      ...withContext(
        watchedContext(progress, occurrence.windowEnd, endChip, wording),
      ),
    },
  };
}

function settledPlanGoal(
  occurrence: GoalOccurrence,
  today: CalendarDateText,
  wording: Wording,
): DayLine {
  const { formatPlanPercent } = wording.formats;
  const words = wording.messages.today.list;
  const open = isOpen(occurrence);
  return {
    ...goalLine(occurrence, today, wording),
    mark: open ? "done" : occurrence.state,
    markLabel: open ? words.goalReached : stateLabelOf(occurrence, wording),
    value: progressOf(occurrence, wording),
    ...withChip(
      occurrence.state === "declined"
        ? undefined
        : { text: formatPlanPercent(occurrence.goal.percent), tone: "ok" },
    ),
    context: open
      ? formatCapitalized(endsOn(occurrence.windowEnd, wording))
      : stateLabelOf(occurrence, wording),
  };
}

function leftPlanGoal(
  occurrence: GoalOccurrence,
  today: CalendarDateText,
  wording: Wording,
): DayLine {
  return {
    ...goalLine(occurrence, today, wording),
    mark: occurrence.state,
    markLabel: stateLabelOf(occurrence, wording),
    value: progressOf(occurrence, wording),
    ...(occurrence.state === "missed" ? { flagged: true } : {}),
    context: stateLabelOf(occurrence, wording),
  };
}

function isSettled(occurrence: GoalOccurrence): boolean {
  return !isOpen(occurrence) && occurrence.state !== "missed";
}

function byPeriodEnd(left: WatchedGoal, right: WatchedGoal): number {
  return left.periodEnd.localeCompare(right.periodEnd);
}

export function goalLines(sources: GoalSources, wording: Wording): GoalLines {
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
      : [watchedGymWeek(gymWeek, today, wording)]),
    ...openTimes.map((period) => watchedTimes(period, today, wording)),
    ...(runningWeek === undefined
      ? []
      : watchedRunningWeek(
          runningWeek,
          sources.weeklyRunningKm,
          today,
          wording,
        )),
    ...watchedPlans.map((occurrence) =>
      watchedPlanGoal(occurrence, today, wording),
    ),
  ];
  return {
    todo: [
      ...unreached
        .filter((occurrence) => !watchedPlans.includes(occurrence))
        .map((occurrence) => leftPlanGoal(occurrence, today, wording)),
      ...times
        .filter((period) => period.standing === "missed")
        .map((period) => leftTimes(period, today, foldedOf(period), wording)),
    ],
    watch: [...watched].sort(byPeriodEnd).map(({ line }) => line),
    done: [
      ...(gymWeek !== undefined && gymReached
        ? [reachedGymWeek(gymWeek, wording)]
        : []),
      ...settled.map((occurrence) =>
        settledPlanGoal(occurrence, today, wording),
      ),
      ...times
        .filter((period) => period.standing === "done")
        .map((period) => keptTimes(period, today, foldedOf(period), wording)),
      ...times
        .filter((period) => period.standing === "declined")
        .map((period) => leftTimes(period, today, foldedOf(period), wording)),
    ],
  };
}
