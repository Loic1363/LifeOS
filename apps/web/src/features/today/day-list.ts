import type {
  CalendarDateText,
  DayResponse,
  GarminActivity,
  GoalsResponse,
  GymDayResponse,
  GymWeek,
  LearningDayResponse,
  PlanDayResponse,
  PlanOccurrence,
  PlanPeriod,
  RecordsResponse,
  RunningWeek,
} from "@lifeos/contracts";
import type { ListGroupTone } from "../../ui";
import { goalLines, reachedDayOf } from "./day-list-goals";
import { loggedLines, promptLines } from "./day-list-log";
import type { DayLine, DayListGroup } from "./day-list-model";
import { nextPlanLine, planLines, type DayRun } from "./day-list-plans";
import { runTexts } from "./day-log-texts";
import type { Wording } from "../../style";

export interface DayListSources {
  readonly day: DayResponse | undefined;
  readonly today: CalendarDateText | undefined;
  readonly planDay?: PlanDayResponse | undefined;
  readonly gymWeek?: GymWeek | undefined;
  readonly runningWeek?: RunningWeek | undefined;
  readonly goals?: GoalsResponse | undefined;
  readonly runs?: readonly GarminActivity[] | undefined;
  readonly learning?: LearningDayResponse | undefined;
  readonly gym?: GymDayResponse | undefined;
  readonly records?: RecordsResponse | undefined;
}

export interface DayList {
  readonly groups: readonly DayListGroup[];
  readonly emptyNote: string;
}

function runOfTheDay(
  runs: readonly GarminActivity[],
  day: CalendarDateText,
  records: RecordsResponse | undefined,
  wording: Wording,
): DayRun | null {
  const texts = runTexts(runs, wording);
  const longest = records?.longestRun ?? null;
  return texts === null
    ? null
    : {
        texts,
        isLongest:
          longest !== null &&
          longest.date === day &&
          runs.some((run) => run.activityId === longest.activityId),
      };
}

const TIMES = "times";

function periodsShown(
  planDay: PlanDayResponse | undefined,
  onToday: boolean,
  today: CalendarDateText,
): readonly PlanPeriod[] {
  return (planDay?.periods ?? []).filter((period) => {
    const reachedOn = reachedDayOf(period, today);
    return reachedOn === null
      ? onToday || period.to === planDay?.date
      : reachedOn === planDay?.date;
  });
}

function isTimeOf(
  periods: readonly PlanPeriod[],
): (occurrence: PlanOccurrence) => boolean {
  return (occurrence) =>
    occurrence.onAnyDay &&
    periods.some((period) => period.planId === occurrence.planId);
}

function group(
  key: ListGroupTone,
  title: string,
  lines: readonly DayLine[],
): readonly DayListGroup[] {
  return lines.length === 0
    ? []
    : [
        {
          key,
          title,
          count: lines.filter((line) => line.uncounted !== true).length,
          lines,
        },
      ];
}

export function dayList(
  sources: DayListSources,
  wording: Wording,
): DayList | null {
  const words = wording.messages.today.list;
  const { day, today } = sources;
  if (day === undefined || today === undefined) {
    return null;
  }
  const onToday = day.date === today;
  const planDay =
    sources.planDay?.date === day.date ? sources.planDay : undefined;
  const periods = periodsShown(planDay, onToday, today);
  const dated = (planDay?.items ?? []).filter(
    (occurrence) => occurrence.goal === null,
  );
  const foldedTimes = dated.filter(isTimeOf(periods));
  const runs = sources.runs ?? [];
  const run = runOfTheDay(runs, day.date, sources.records, wording);
  const plans = planLines(
    dated.filter((occurrence) => !foldedTimes.includes(occurrence)),
    today,
    day.date,
    run,
    wording,
  );
  const goals = goalLines(
    {
      today,
      onToday,
      goalOccurrences: periods.flatMap((period) =>
        period.unit === TIMES || period.toActOn === null
          ? []
          : [period.toActOn],
      ),
      timesPeriods: periods.filter((period) => period.unit === TIMES),
      foldedTimes,
      gymWeek: sources.gymWeek,
      runningWeek: sources.runningWeek,
      weeklyRunningKm: sources.goals?.weeklyRunningKm ?? null,
    },
    wording,
  );
  const next = onToday ? (planDay?.next ?? null) : null;
  return {
    groups: [
      ...group("todo", onToday ? words.toDoToday : words.toDo, [
        ...plans.todo,
        ...goals.todo,
        ...promptLines(day, wording),
        ...(next === null ? [] : [nextPlanLine(next, today, wording)]),
      ]),
      ...group("watch", words.toWatch, goals.watch),
      ...group("done", words.done, [
        ...plans.done,
        ...goals.done,
        ...loggedLines(
          {
            day,
            learning: sources.learning,
            gym: sources.gym,
            run: plans.carryTheRun ? null : run,
            runCount: runs.length,
          },
          wording,
        ),
      ]),
    ],
    emptyNote: onToday ? words.nothingToday : words.nothingThatDay,
  };
}
