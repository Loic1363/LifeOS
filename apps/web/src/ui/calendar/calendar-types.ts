import type { MarkerArea } from "../AreaMarker/AreaMarker";
import type { MarkedState } from "../StateMark/StateMark";

export type CalendarTone = MarkerArea;

export type CalendarMark = Exclude<MarkedState, "planned">;

export type PeriodStanding = "open" | "done" | "declined" | "missed";

export interface DayEntry {
  readonly key: string;
  readonly tone: CalendarTone;
  readonly title: string;
  readonly time: string;
  readonly state?: MarkedState;
  readonly label: string;
}

export interface PeriodEntry {
  readonly key: string;
  readonly tone: CalendarTone;
  readonly title: string;
  readonly progress: string;
  readonly standing: PeriodStanding;
  readonly label: string;
  readonly onOpen: () => void;
}

export interface CalendarDay {
  readonly key: string;
  readonly dayNumber: string;
  readonly heading: string;
  readonly label: string;
  readonly outside: boolean;
  readonly today: boolean;
  readonly selected: boolean;
  readonly holiday: boolean;
  readonly weight: string | null;
  readonly entries: readonly DayEntry[];
  readonly onOpen: () => void;
}

export interface MonthWeek {
  readonly key: string;
  readonly label: string;
  readonly days: readonly CalendarDay[];
  readonly periods: readonly PeriodEntry[];
}
