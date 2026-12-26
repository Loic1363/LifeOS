import type {
  AlcoholFreeStretchResponse,
  CalendarDateText,
  GarminDay,
  ScoreResponse,
} from "@lifeos/contracts";
import { daysBetween, toLocalDate } from "../../../data";
import type { Wording } from "../../../style";
import type { AtlasDayGroup } from "../atlas/atlas-day-list";
import type { GreetingPeriod } from "./greeting-period";

const MILLISECONDS_PER_DAY = 86_400_000;
const FULL_STOP = ".";

export interface NightFacts {
  readonly seconds: number;
  readonly score: number | null;
}

export interface ClosedRoutine {
  readonly name: string;
  readonly done: boolean;
}

export interface RoutineFacts {
  readonly open: readonly string[];
  readonly closed: readonly ClosedRoutine[];
}

export interface ScoreChangeFacts {
  readonly points: number;
  readonly days: number;
}

export interface GreetingFacts {
  readonly night: NightFacts | null;
  readonly routines: RoutineFacts;
  readonly stretchDays: number | null;
  readonly scoreChange: ScoreChangeFacts | null;
  readonly steps: number | null;
  readonly bedtime: string | null;
}

export interface GreetingSources {
  readonly garminDay: GarminDay | undefined;
  readonly groups: readonly AtlasDayGroup[];
  readonly stretch: AlcoholFreeStretchResponse | undefined;
  readonly score: ScoreResponse | undefined;
  readonly bedtime: string | null | undefined;
  readonly now: Date;
}

export function firstNameOf(displayName: string | undefined): string | null {
  const [first] = (displayName ?? "").trim().split(/\s+/);
  return first === undefined || first === "" ? null : first;
}

export function nightOf(day: GarminDay | undefined): NightFacts | null {
  const seconds = day?.sleep?.totalSeconds ?? null;
  return seconds === null || seconds <= 0
    ? null
    : { seconds, score: day?.sleep?.score ?? null };
}

function isRoutine(line: AtlasDayGroup["lines"][number]): boolean {
  return line.action?.kind === "occurrence" && line.uncounted !== true;
}

export function routineFactsOf(groups: readonly AtlasDayGroup[]): RoutineFacts {
  const linesOf = (key: AtlasDayGroup["key"]) =>
    groups
      .filter((group) => group.key === key)
      .flatMap((group) => group.lines)
      .filter(isRoutine);
  return {
    open: linesOf("todo").map((line) => line.name),
    closed: linesOf("closed").map((line) => ({
      name: line.name,
      done: line.mark === "done",
    })),
  };
}

export function stretchDaysOf(
  stretch: AlcoholFreeStretchResponse | undefined,
  now: Date,
): number | null {
  if (stretch?.state !== "counting") {
    return null;
  }
  const elapsed =
    now.getTime() - new Date(stretch.currentStretchStart).getTime();
  return Math.max(0, Math.floor(elapsed / MILLISECONDS_PER_DAY));
}

export function scoreChangeOf(
  score: ScoreResponse | undefined,
): ScoreChangeFacts | null {
  return score === undefined
    ? null
    : {
        points: score.change,
        days: daysBetween(score.changeSince, score.date),
      };
}

export function greetingFactsOf({
  garminDay,
  groups,
  stretch,
  score,
  bedtime,
  now,
}: GreetingSources): GreetingFacts {
  return {
    night: nightOf(garminDay),
    routines: routineFactsOf(groups),
    stretchDays: stretchDaysOf(stretch, now),
    scoreChange: scoreChangeOf(score),
    steps: garminDay?.steps ?? null,
    bedtime: bedtime ?? null,
  };
}

export function greetingTitle(
  period: GreetingPeriod,
  firstName: string | null,
  wording: Wording,
): string {
  const words = wording.messages.studioToday.greeting;
  return firstName === null
    ? words.withoutName[period]
    : words[period](firstName);
}

export function otherDayTitle(day: CalendarDateText, wording: Wording): string {
  const { formatCapitalized, formatDayInFull } = wording.formats;
  return formatCapitalized(formatDayInFull(toLocalDate(day)));
}

type Clause = string | null;

function sentenceOf(
  clauses: readonly Clause[],
  fallback: string,
  wording: Wording,
): string {
  const { formatCapitalized, formatListed } = wording.formats;
  const present = clauses.filter((clause) => clause !== null);
  return present.length === 0
    ? fallback
    : `${formatCapitalized(formatListed(present))}${FULL_STOP}`;
}

function sleepClause(night: NightFacts | null, wording: Wording): Clause {
  const { clauses } = wording.messages.studioToday.greeting;
  const { formatDuration, formatFigure } = wording.formats;
  if (night === null) {
    return null;
  }
  const duration = formatDuration(night.seconds);
  return night.score === null
    ? clauses.sleep(duration)
    : clauses.sleepWithScore(duration, formatFigure(night.score));
}

function stepsText(steps: number, wording: Wording): string {
  return wording.formats.stepsParts(steps).value;
}

function morningClauses(facts: GreetingFacts, wording: Wording): Clause[] {
  const { clauses } = wording.messages.studioToday.greeting;
  const { open, closed } = facts.routines;
  const first = open[0] ?? closed[0]?.name;
  const count = open.length + closed.length;
  return [
    sleepClause(facts.night, wording),
    first === undefined ? null : clauses.routinesToday(count, first),
  ];
}

function scoreClause(
  change: ScoreChangeFacts | null,
  wording: Wording,
): Clause {
  const { clauses } = wording.messages.studioToday.greeting;
  if (change === null) {
    return null;
  }
  if (change.points === 0) {
    return clauses.scoreUnchanged(change.days);
  }
  return change.points > 0
    ? clauses.scoreUp(change.points, change.days)
    : clauses.scoreDown(-change.points, change.days);
}

function afternoonClauses(facts: GreetingFacts, wording: Wording): Clause[] {
  const { clauses } = wording.messages.studioToday.greeting;
  const left = facts.routines.open.length;
  return [
    facts.stretchDays === null || facts.stretchDays < 1
      ? null
      : clauses.withoutDrink(facts.stretchDays),
    left === 0 ? null : clauses.routinesLeft(left),
    scoreClause(facts.scoreChange, wording),
  ];
}

function eveningClauses(facts: GreetingFacts, wording: Wording): Clause[] {
  const { clauses } = wording.messages.studioToday.greeting;
  const left = facts.routines.open.length;
  return [
    left === 0 ? null : clauses.routinesBeforeBed(left),
    facts.steps === null
      ? null
      : clauses.stepsSoFar(stepsText(facts.steps, wording)),
  ];
}

function nightClauses(facts: GreetingFacts, wording: Wording): Clause[] {
  const { clauses } = wording.messages.studioToday.greeting;
  const [open] = facts.routines.open;
  return [
    facts.bedtime === null ? null : clauses.bedtime(facts.bedtime),
    open === undefined ? null : clauses.stillOpen(open),
  ];
}

const CLAUSES_OF: Readonly<
  Record<
    GreetingPeriod,
    (facts: GreetingFacts, wording: Wording) => readonly Clause[]
  >
> = {
  morning: morningClauses,
  afternoon: afternoonClauses,
  evening: eveningClauses,
  night: nightClauses,
};

export function greetingSentence(
  period: GreetingPeriod,
  facts: GreetingFacts,
  wording: Wording,
): string {
  return sentenceOf(
    CLAUSES_OF[period](facts, wording),
    wording.messages.studioToday.greeting.fallback,
    wording,
  );
}

export function otherDaySentence(
  facts: GreetingFacts,
  wording: Wording,
): string {
  const { clauses, otherDayFallback } = wording.messages.studioToday.greeting;
  const { open, closed } = facts.routines;
  const count = open.length + closed.length;
  const done = closed.filter((routine) => routine.done).length;
  return sentenceOf(
    [
      sleepClause(facts.night, wording),
      count === 0 ? null : clauses.routinesDone(done, count),
      facts.steps === null
        ? null
        : clauses.steps(stepsText(facts.steps, wording)),
    ],
    otherDayFallback,
    wording,
  );
}
