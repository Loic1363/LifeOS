import type { CalendarDateText, Occurrence } from "@lifeos/contracts";
import { toLocalDate, type LocalMoment } from "../../data";
import { formatDate, formatDayHeading, formatWeekday } from "../../style";
import type {
  MonthBar,
  MonthCell,
  MonthGridProps,
  MonthLine,
  MonthWeek,
  TimeGridBar,
  TimeGridBlock,
  TimeGridDay,
  TimeGridMore,
  TimeGridProps,
} from "../../ui";
import { stateLabelOf } from "../plans/occurrence-view";
import type { CalendarDirectory } from "./calendar-directory";
import { weeksOf } from "./calendar-view";
import {
  MINUTES_PER_HOUR,
  allDayBars,
  busyHours,
  daySegments,
  densityOf,
  isShownInTimeGrid,
  limitBars,
  placeInLanes,
  type PlacedBar,
  type PlacedSegment,
} from "./event-layout";
import {
  occurrenceMark,
  occurrenceTimeText,
  occurrenceLabel,
  occurrenceTitle,
  runFiguresText,
} from "./occurrence-detail";

export type OpenOccurrence = (
  occurrence: Occurrence,
  anchor: HTMLElement,
) => void;

const DETAIL_FROM_MINUTES = 75;
const PLANS_LINE_TITLE = "Plans";
const PLANS_LINE_TONE = "home";
const SEPARATOR = " · ";

function dayLabel(day: CalendarDateText): string {
  return formatDate(toLocalDate(day));
}

function hoursOfMinute(minute: number): number {
  return minute / MINUTES_PER_HOUR;
}

function timeOfMinute(minute: number): string {
  const hours = Math.floor(minute / MINUTES_PER_HOUR);
  return `${String(hours).padStart(2, "0")}:${String(minute % MINUTES_PER_HOUR).padStart(2, "0")}`;
}

function isHoliday(
  occurrences: readonly Occurrence[],
  day: CalendarDateText,
): boolean {
  return occurrences.some(
    (occurrence) =>
      occurrence.kind === "holiday" &&
      occurrence.startDate <= day &&
      day <= occurrence.endDate,
  );
}

function blockOf(
  segment: PlacedSegment,
  day: CalendarDateText,
  directory: CalendarDirectory,
  onOpen: OpenOccurrence,
): TimeGridBlock {
  const { occurrence } = segment;
  const calendar = directory(occurrence);
  const minutes = segment.endMinute - segment.startMinute;
  const time = occurrenceTimeText(occurrence);
  const detail = runFiguresText(occurrence);
  return {
    key: `${occurrence.key}#${day}`,
    tone: calendar.tone,
    ...occurrenceMark(occurrence),
    title: occurrenceTitle(occurrence),
    time,
    ...(detail !== undefined && minutes >= DETAIL_FROM_MINUTES
      ? { detail }
      : {}),
    label: occurrenceLabel(occurrence, time, calendar.name),
    startHours: hoursOfMinute(segment.startMinute),
    lengthHours: hoursOfMinute(minutes),
    lane: segment.lane,
    lanes: segment.lanes,
    density: densityOf(minutes),
    onOpen: (anchor) => {
      onOpen(occurrence, anchor);
    },
  };
}

export interface TimeGridSources {
  readonly days: readonly CalendarDateText[];
  readonly occurrences: readonly Occurrence[];
  readonly directory: CalendarDirectory;
  readonly now: LocalMoment;
  readonly onOpen: OpenOccurrence;
  readonly onOpenDay: (day: CalendarDateText) => void;
}

export type TimeGridModel = Pick<
  TimeGridProps,
  "days" | "bars" | "more" | "barLanes"
> & { readonly nowLabel?: string };

function isAllDayPlan(occurrence: Occurrence): boolean {
  return occurrence.plan !== null && !isShownInTimeGrid(occurrence);
}

function timeGridBarOf(
  bar: PlacedBar,
  directory: CalendarDirectory,
  onOpen: OpenOccurrence,
): TimeGridBar {
  const calendar = directory(bar.occurrence);
  return {
    key: bar.occurrence.key,
    tone: calendar.tone,
    ...occurrenceMark(bar.occurrence),
    title: occurrenceTitle(bar.occurrence),
    label: occurrenceLabel(
      bar.occurrence,
      occurrenceTimeText(bar.occurrence).toLowerCase(),
      calendar.name,
    ),
    column: bar.column,
    span: bar.span,
    lane: bar.lane,
    continuesBefore: bar.continuesBefore,
    continuesAfter: bar.continuesAfter,
    onOpen: (anchor) => {
      onOpen(bar.occurrence, anchor);
    },
  };
}

type FoldedPlans = Pick<
  TimeGridBar & MonthLine,
  "key" | "tone" | "marks" | "title" | "label"
>;

function plansOfTheDay(
  plans: readonly Occurrence[],
  day: CalendarDateText,
): Occurrence[] {
  return plans
    .filter((occurrence) => occurrence.startDate === day)
    .sort((left, right) => left.title.localeCompare(right.title, "en"));
}

function foldedPlans(
  plans: readonly Occurrence[],
  day: CalendarDateText,
): FoldedPlans {
  const count = String(plans.length);
  const told = plans.map((occurrence) =>
    occurrence.plan === null
      ? occurrence.title
      : `${occurrenceTitle(occurrence)}, ${stateLabelOf(occurrence.plan)}`,
  );
  return {
    key: `plans@${day}`,
    tone: PLANS_LINE_TONE,
    marks: plans.flatMap((occurrence) =>
      occurrence.plan === null
        ? []
        : [{ key: occurrence.key, state: occurrence.plan.state }],
    ),
    title: `${PLANS_LINE_TITLE}${SEPARATOR}${count}`,
    label: `${count} plans on ${dayLabel(day)}: ${told.join("; ")}`,
  };
}

function foldedPlansBar(
  plans: readonly Occurrence[],
  day: CalendarDateText,
  column: number,
  lane: number,
  onOpenDay: (day: CalendarDateText) => void,
): TimeGridBar {
  return {
    ...foldedPlans(plans, day),
    column,
    span: 1,
    lane,
    continuesBefore: false,
    continuesAfter: false,
    onOpen: () => {
      onOpenDay(day);
    },
  };
}

function planBarsOf(
  plans: readonly Occurrence[],
  days: readonly CalendarDateText[],
  lane: number,
  directory: CalendarDirectory,
  onOpen: OpenOccurrence,
  onOpenDay: (day: CalendarDateText) => void,
): readonly TimeGridBar[] {
  return days.flatMap((day, column) => {
    const ofTheDay = plansOfTheDay(plans, day);
    const [only] = ofTheDay;
    if (only === undefined) {
      return [];
    }
    return ofTheDay.length === 1
      ? [
          timeGridBarOf(
            {
              occurrence: only,
              column,
              span: 1,
              lane,
              continuesBefore: false,
              continuesAfter: false,
            },
            directory,
            onOpen,
          ),
        ]
      : [foldedPlansBar(ofTheDay, day, column, lane, onOpenDay)];
  });
}

export function timeGridModel(sources: TimeGridSources): TimeGridModel {
  const { days, occurrences, directory, now, onOpen, onOpenDay } = sources;
  const gridDays: TimeGridDay[] = days.map((day) => {
    const segments = daySegments(occurrences, day);
    const today = day === now.date;
    return {
      key: day,
      heading: formatDayHeading(toLocalDate(day)),
      label: dayLabel(day),
      today,
      holiday: isHoliday(occurrences, day),
      blocks: placeInLanes(segments).map((segment) =>
        blockOf(segment, day, directory, onOpen),
      ),
      busyHours: busyHours(segments),
      ...(today ? { nowHours: hoursOfMinute(now.minute) } : {}),
    };
  });
  const severalDays = days.length > 1;
  const plans = severalDays ? occurrences.filter(isAllDayPlan) : [];
  const limited = limitBars(
    allDayBars(
      severalDays
        ? occurrences.filter((occurrence) => !isAllDayPlan(occurrence))
        : occurrences,
      days,
    ),
    days.length,
  );
  const planBars = planBarsOf(
    plans,
    days,
    limited.lanes,
    directory,
    onOpen,
    onOpenDay,
  );
  const bars: TimeGridBar[] = [
    ...limited.bars.map((bar) => timeGridBarOf(bar, directory, onOpen)),
    ...planBars,
  ];
  const more: TimeGridMore[] = limited.hidden.flatMap(({ column, count }) => {
    const day = days[column];
    return day === undefined
      ? []
      : [
          {
            column,
            lane: limited.lanes - 1,
            label: `+ ${String(count)} more`,
            onOpen: () => {
              onOpenDay(day);
            },
          },
        ];
  });
  return {
    days: gridDays,
    bars,
    more,
    barLanes: limited.lanes + (planBars.length > 0 ? 1 : 0),
    ...(days.includes(now.date) ? { nowLabel: timeOfMinute(now.minute) } : {}),
  };
}

export interface MonthGridSources {
  readonly date: CalendarDateText;
  readonly days: readonly CalendarDateText[];
  readonly occurrences: readonly Occurrence[];
  readonly directory: CalendarDirectory;
  readonly today: CalendarDateText;
  readonly onOpen: OpenOccurrence;
  readonly onOpenDay: (day: CalendarDateText) => void;
  readonly onCreate: (day: CalendarDateText) => void;
  readonly foldPlans: boolean;
}

const FOLDED_FROM_PLANS = 2;

function byStartTime(left: Occurrence, right: Occurrence): number {
  return (
    (left.startTime ?? "").localeCompare(right.startTime ?? "") ||
    left.title.localeCompare(right.title, "en")
  );
}

function lineOf(
  occurrence: Occurrence,
  day: CalendarDateText,
  directory: CalendarDirectory,
  onOpen: OpenOccurrence,
): MonthLine {
  const calendar = directory(occurrence);
  const time = occurrence.startTime ?? "";
  return {
    key: `${occurrence.key}#${day}`,
    tone: calendar.tone,
    ...occurrenceMark(occurrence),
    title: occurrenceTitle(occurrence),
    time,
    label: occurrenceLabel(occurrence, time, calendar.name),
    onOpen: (anchor) => {
      onOpen(occurrence, anchor);
    },
  };
}

function monthBarOf(
  bar: PlacedBar,
  week: CalendarDateText,
  directory: CalendarDirectory,
  onOpen: OpenOccurrence,
): MonthBar {
  const { occurrence } = bar;
  const calendar = directory(occurrence);
  return {
    key: `${occurrence.key}#${week}`,
    tone: calendar.tone,
    ...occurrenceMark(occurrence),
    title: occurrenceTitle(occurrence),
    label: occurrenceLabel(
      occurrence,
      occurrenceTimeText(occurrence).toLowerCase(),
      calendar.name,
    ),
    column: bar.column,
    span: bar.span,
    lane: bar.lane,
    continuesBefore: bar.continuesBefore,
    continuesAfter: bar.continuesAfter,
    onOpen: (anchor) => {
      onOpen(occurrence, anchor);
    },
  };
}

function sameMonth(day: CalendarDateText, date: CalendarDateText): boolean {
  return day.slice(0, "YYYY-MM".length) === date.slice(0, "YYYY-MM".length);
}

function foldedPlansByDay(
  occurrences: readonly Occurrence[],
  days: readonly CalendarDateText[],
): ReadonlyMap<CalendarDateText, readonly Occurrence[]> {
  const plans = occurrences.filter((occurrence) => occurrence.plan !== null);
  return new Map(
    days.flatMap((day): [CalendarDateText, readonly Occurrence[]][] => {
      const ofTheDay = plansOfTheDay(plans, day);
      return ofTheDay.length >= FOLDED_FROM_PLANS ? [[day, ofTheDay]] : [];
    }),
  );
}

function foldedPlansLine(
  plans: readonly Occurrence[],
  day: CalendarDateText,
  onOpenDay: (day: CalendarDateText) => void,
): MonthLine {
  return {
    ...foldedPlans(plans, day),
    time: "",
    onOpen: () => {
      onOpenDay(day);
    },
  };
}

export function monthGridModel(
  sources: MonthGridSources,
): Pick<MonthGridProps, "weekdays" | "weeks"> {
  const { date, days, occurrences, directory, today } = sources;
  const weeks = weeksOf(days);
  const folded = sources.foldPlans
    ? foldedPlansByDay(occurrences, days)
    : new Map<CalendarDateText, readonly Occurrence[]>();
  const shown = occurrences.filter(
    (occurrence) =>
      occurrence.plan === null || !folded.has(occurrence.startDate),
  );
  const timed = shown.filter(isShownInTimeGrid);
  const foldedLinesOf = (day: CalendarDateText): MonthLine[] => {
    const plans = folded.get(day);
    return plans === undefined
      ? []
      : [foldedPlansLine(plans, day, sources.onOpenDay)];
  };
  const cellOf = (day: CalendarDateText): MonthCell => ({
    key: day,
    dayNumber: String(toLocalDate(day).getDate()),
    label: dayLabel(day),
    outside: !sameMonth(day, date),
    today: day === today,
    holiday: isHoliday(occurrences, day),
    lines: [
      ...foldedLinesOf(day),
      ...timed
        .filter((occurrence) => occurrence.startDate === day)
        .sort(byStartTime)
        .map((occurrence) =>
          lineOf(occurrence, day, directory, sources.onOpen),
        ),
    ],
    onOpenDay: () => {
      sources.onOpenDay(day);
    },
    onCreate: () => {
      sources.onCreate(day);
    },
  });
  const weekOf = (week: readonly CalendarDateText[]): MonthWeek => {
    const key = week[0] ?? "";
    return {
      key,
      cells: week.map(cellOf),
      bars: allDayBars(shown, week).map((bar) =>
        monthBarOf(bar, key, directory, sources.onOpen),
      ),
    };
  };
  return {
    weekdays: (weeks[0] ?? []).map((day) => formatWeekday(toLocalDate(day))),
    weeks: weeks.map(weekOf),
  };
}
