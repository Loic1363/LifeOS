import { IssueCollector, type Validated } from "../validation/issue.js";
import {
  EVERY_SOURCE_INCLUDED,
  type SourceSwitches,
} from "./automatic-sources.js";
import { type CalendarColor, isCalendarColor } from "./calendar-color.js";

export const CALENDAR_NAME_MIN_LENGTH = 1;
export const CALENDAR_NAME_MAX_LENGTH = 40;

export interface CalendarDetails {
  readonly name: string;
  readonly color: CalendarColor;
  readonly visible: boolean;
  readonly sources: SourceSwitches;
}

export interface UserCalendar extends CalendarDetails {
  readonly id: number;
  readonly isDefault: boolean;
}

export interface CalendarDraft {
  readonly name: string;
  readonly color: string;
  readonly visible: boolean;
  readonly sources: SourceSwitches;
}

export const DEFAULT_CALENDAR: CalendarDetails = {
  name: "My calendar",
  color: "sleep",
  visible: true,
  sources: EVERY_SOURCE_INCLUDED,
};

const FALLBACK_COLOR: CalendarColor = "neutral";

export function createCalendarDetails(
  draft: CalendarDraft,
): Validated<CalendarDetails> {
  const collector = new IssueCollector();
  const name = draft.name.trim();
  if (
    name.length < CALENDAR_NAME_MIN_LENGTH ||
    name.length > CALENDAR_NAME_MAX_LENGTH
  ) {
    collector.add(
      ["name"],
      `must be between ${String(CALENDAR_NAME_MIN_LENGTH)} and ${String(CALENDAR_NAME_MAX_LENGTH)} characters`,
    );
  }
  if (!isCalendarColor(draft.color)) {
    collector.add(["color"], "must be one of the calendar colours");
  }
  return collector.result(() => ({
    name,
    color: isCalendarColor(draft.color) ? draft.color : FALLBACK_COLOR,
    visible: draft.visible,
    sources: {
      belgianHolidays: draft.sources.belgianHolidays,
      runs: draft.sources.runs,
      outings: draft.sources.outings,
      workouts: draft.sources.workouts,
      plans: draft.sources.plans,
    },
  }));
}

export function canBeDeleted(calendar: UserCalendar): boolean {
  return !calendar.isDefault;
}
