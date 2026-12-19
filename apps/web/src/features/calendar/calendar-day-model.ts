import type {
  CalendarDateText,
  LoggedWeight,
  Occurrence,
  PlanPeriod,
} from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import {
  formatDate,
  formatDayHeading,
  formatDistance,
  formatDuration,
  formatMonth,
  formatPace,
  formatTimeRange,
  formatWeekday,
  formatWeight,
  englishWording,
} from "../../style";
import type {
  CalendarDay,
  CalendarTone,
  DayEntry,
  MonthWeek,
  PeriodEntry,
} from "../../ui";
import {
  PLAN_TONES,
  lineContextOf,
  stateLabelOf,
  whenTextOf,
} from "../plans/occurrence-view";
import { periodProgress, periodWords } from "../plans/plan-view";
import type { CalendarDirectory } from "./calendar-directory";
import { weeksOf } from "./calendar-view";
import { coversDay } from "./event-times";

export const ENTRY_GROUPS = ["routine", "event", "outing", "activity"] as const;

export type EntryGroup = (typeof ENTRY_GROUPS)[number];

export interface DayItem extends DayEntry {
  readonly group: EntryGroup;
  readonly occurrence: Occurrence;
  readonly detail: string;
}

export interface CalendarFacts {
  readonly occurrences: readonly Occurrence[];
  readonly periods: readonly PlanPeriod[];
  readonly weights: readonly LoggedWeight[];
  readonly directory: CalendarDirectory;
  readonly today: CalendarDateText;
  readonly routinesShown: boolean;
}

export interface DayOpening {
  readonly selectedDay: CalendarDateText | null;
  readonly onOpenDay: (day: CalendarDateText) => void;
}

export const ALL_DAY = "All day";
export const HOLIDAY_NOTE = "Public holiday in Belgium";

const SEPARATOR = " · ";
const TIMES = "times";

export function groupOf(occurrence: Occurrence): EntryGroup {
  switch (occurrence.kind) {
    case "plan":
      return "routine";
    case "event":
    case "holiday":
      return "event";
    case "outing":
      return "outing";
    case "run":
    case "workout":
      return "activity";
  }
}

function timeOn(occurrence: Occurrence, day: CalendarDateText): string {
  return occurrence.allDay ||
    occurrence.startTime === null ||
    occurrence.startDate !== day
    ? ""
    : occurrence.startTime;
}

function runFigures(occurrence: Occurrence): readonly string[] {
  const { run } = occurrence;
  if (run === null) {
    return [];
  }
  return [
    ...(run.distanceM === null ? [] : [formatDistance(run.distanceM)]),
    ...(run.paceSecondsPerKm === null
      ? []
      : [formatPace(run.paceSecondsPerKm)]),
    ...(run.durationSeconds === null
      ? []
      : [formatDuration(run.durationSeconds)]),
  ];
}

function whenOf(occurrence: Occurrence, day: CalendarDateText): string {
  if (occurrence.allDay || occurrence.startTime === null) {
    return occurrence.startDate === occurrence.endDate
      ? ALL_DAY
      : `${formatDate(toLocalDate(occurrence.startDate))} – ${formatDate(toLocalDate(occurrence.endDate))}`;
  }
  if (occurrence.startDate !== day) {
    return `Since ${formatDate(toLocalDate(occurrence.startDate))}`;
  }
  return occurrence.endTime === null
    ? occurrence.startTime
    : formatTimeRange(occurrence.startTime, occurrence.endTime);
}

function detailOf(
  occurrence: Occurrence,
  day: CalendarDateText,
  calendarName: string,
): string {
  if (occurrence.plan !== null) {
    return [
      whenTextOf(occurrence.plan, englishWording),
      ...(lineContextOf(occurrence.plan, englishWording) === undefined
        ? []
        : [lineContextOf(occurrence.plan, englishWording) ?? ""]),
    ].join(SEPARATOR);
  }
  if (occurrence.kind === "holiday") {
    return HOLIDAY_NOTE;
  }
  return [
    whenOf(occurrence, day),
    ...runFigures(occurrence),
    calendarName,
  ].join(SEPARATOR);
}

function itemOf(
  occurrence: Occurrence,
  day: CalendarDateText,
  directory: CalendarDirectory,
): DayItem {
  const calendar = directory(occurrence);
  const time = timeOn(occurrence, day);
  const state = occurrence.plan?.state;
  return {
    key: `${occurrence.key}#${day}`,
    group: groupOf(occurrence),
    tone: calendar.tone,
    title: occurrence.title,
    time,
    ...(state === undefined ? {} : { state }),
    label: [
      occurrence.title,
      ...(time === "" ? [] : [time]),
      calendar.name,
      ...(occurrence.plan === null
        ? []
        : [stateLabelOf(occurrence.plan, englishWording)]),
    ].join(", "),
    occurrence,
    detail: detailOf(occurrence, day, calendar.name),
  };
}

function inDayOrder(left: DayItem, right: DayItem): number {
  const lastTime = "99:99";
  return (
    ENTRY_GROUPS.indexOf(left.group) - ENTRY_GROUPS.indexOf(right.group) ||
    (left.time === "" ? lastTime : left.time).localeCompare(
      right.time === "" ? lastTime : right.time,
    ) ||
    left.title.localeCompare(right.title, "en") ||
    left.key.localeCompare(right.key, "en")
  );
}

export function itemsOfDay(
  facts: CalendarFacts,
  day: CalendarDateText,
): readonly DayItem[] {
  return facts.occurrences
    .filter(
      (occurrence) =>
        coversDay(occurrence, day) &&
        (facts.routinesShown || occurrence.plan === null),
    )
    .map((occurrence) => itemOf(occurrence, day, facts.directory))
    .sort(inDayOrder);
}

export function weightOfDay(
  weights: readonly LoggedWeight[],
  day: CalendarDateText,
): string | null {
  const logged = weights.find(
    (weight) => weight.date === day && !weight.estimated,
  );
  return logged === undefined ? null : formatWeight(logged.weightKg);
}

export function periodsOver(
  facts: CalendarFacts,
  from: CalendarDateText,
  to: CalendarDateText,
): readonly PlanPeriod[] {
  if (!facts.routinesShown) {
    return [];
  }
  return facts.periods
    .filter((period) => period.from <= to && period.to >= from)
    .sort(
      (left, right) =>
        left.title.localeCompare(right.title, "en") ||
        left.planId - right.planId ||
        left.to.localeCompare(right.to),
    );
}

export function periodTone(period: PlanPeriod): CalendarTone {
  return PLAN_TONES[period.category];
}

function shortProgress(period: PlanPeriod): string {
  return period.unit === TIMES
    ? `${String(period.amount)}/${String(period.target)}`
    : `${String(period.percent)} %`;
}

export function shownStanding(period: PlanPeriod): PlanPeriod["standing"] {
  return period.standing === "done" && period.amount < period.target
    ? "declined"
    : period.standing;
}

export function dayToOpenFor(
  period: PlanPeriod,
  today: CalendarDateText,
): CalendarDateText {
  if (period.from <= today && today <= period.to) {
    return today;
  }
  return period.to < today ? period.to : period.from;
}

function monthOf(day: CalendarDateText): string {
  return day.slice(0, "YYYY-MM".length);
}

export function namedMonth(
  period: Pick<PlanPeriod, "from" | "to">,
  first: CalendarDateText,
  last: CalendarDateText,
): string | null {
  const weekStraddles = monthOf(first) !== monthOf(last);
  const withinOneMonth = monthOf(period.from) === monthOf(period.to);
  const coversTheWeek = period.from <= first && period.to >= last;
  return weekStraddles && withinOneMonth && !coversTheWeek
    ? formatMonth(toLocalDate(period.from))
    : null;
}

function withMonth(text: string, month: string | null): string {
  return month === null ? text : `${text}${SEPARATOR}${month}`;
}

function periodEntry(
  period: PlanPeriod,
  facts: CalendarFacts,
  opening: DayOpening,
  first: CalendarDateText,
  last: CalendarDateText,
): PeriodEntry {
  const month = namedMonth(period, first, last);
  return {
    key: `${String(period.planId)}@${period.to}#${first}`,
    tone: periodTone(period),
    title: period.title,
    progress: withMonth(shortProgress(period), month),
    standing: shownStanding(period),
    label: `${period.title}, ${withMonth(periodProgress(period), month)}, ${periodWords(period, facts.today).toLowerCase()}`,
    onOpen: () => {
      opening.onOpenDay(dayToOpenFor(period, facts.today));
    },
  };
}

function dayOf(
  day: CalendarDateText,
  facts: CalendarFacts,
  opening: DayOpening,
  outside: boolean,
): CalendarDay {
  const date = toLocalDate(day);
  const entries = itemsOfDay(facts, day);
  return {
    key: day,
    dayNumber: String(date.getDate()),
    heading: formatDayHeading(date),
    label: formatDate(date),
    outside,
    today: day === facts.today,
    selected: day === opening.selectedDay,
    holiday: entries.some((entry) => entry.occurrence.kind === "holiday"),
    weight: weightOfDay(facts.weights, day),
    entries,
    onOpen: () => {
      opening.onOpenDay(day);
    },
  };
}

function sameMonth(day: CalendarDateText, date: CalendarDateText): boolean {
  return day.slice(0, "YYYY-MM".length) === date.slice(0, "YYYY-MM".length);
}

export interface MonthModel {
  readonly weekdays: readonly string[];
  readonly weeks: readonly MonthWeek[];
}

export function monthModel(
  date: CalendarDateText,
  days: readonly CalendarDateText[],
  facts: CalendarFacts,
  opening: DayOpening,
): MonthModel {
  const weeks = weeksOf(days);
  return {
    weekdays: (weeks[0] ?? []).map((day) => formatWeekday(toLocalDate(day))),
    weeks: weeks.flatMap((week): MonthWeek[] => {
      const first = week[0];
      const last = week.at(-1);
      if (first === undefined || last === undefined) {
        return [];
      }
      return [
        {
          key: first,
          label: `week of ${formatDate(toLocalDate(first))}`,
          days: week.map((day) =>
            dayOf(day, facts, opening, !sameMonth(day, date)),
          ),
          periods: periodsOver(facts, first, last).map((period) =>
            periodEntry(period, facts, opening, first, last),
          ),
        },
      ];
    }),
  };
}

export interface WeekModel {
  readonly days: readonly CalendarDay[];
  readonly periods: readonly PeriodEntry[];
}

export function weekModel(
  days: readonly CalendarDateText[],
  facts: CalendarFacts,
  opening: DayOpening,
): WeekModel {
  const first = days[0];
  const last = days.at(-1);
  return {
    days: days.map((day) => dayOf(day, facts, opening, false)),
    periods:
      first === undefined || last === undefined
        ? []
        : periodsOver(facts, first, last).map((period) =>
            periodEntry(period, facts, opening, first, last),
          ),
  };
}

export interface DayDetail {
  readonly day: CalendarDateText;
  readonly weight: string | null;
  readonly groups: readonly {
    readonly group: EntryGroup;
    readonly items: readonly DayItem[];
  }[];
  readonly periods: readonly PlanPeriod[];
}

export function dayDetail(
  facts: CalendarFacts,
  day: CalendarDateText,
): DayDetail {
  const items = itemsOfDay(facts, day);
  return {
    day,
    weight: weightOfDay(facts.weights, day),
    groups: ENTRY_GROUPS.flatMap((group) => {
      const ofGroup = items.filter((item) => item.group === group);
      return ofGroup.length === 0 ? [] : [{ group, items: ofGroup }];
    }),
    periods: periodsOver(facts, day, day),
  };
}
