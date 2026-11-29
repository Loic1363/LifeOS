import type { MarkerArea } from "../AreaMarker/AreaMarker";
import type { MarkedState } from "../StateMark/StateMark";

export type CalendarTone = MarkerArea;

export type CalendarMark = Exclude<MarkedState, "planned">;

export type EventDensity = "line" | "short" | "regular" | "tall";

export type OpenFromElement = (anchor: HTMLElement) => void;

export interface TimeGridBlock {
  readonly key: string;
  readonly tone: CalendarTone;
  readonly mark?: CalendarMark;
  readonly markLabel?: string;
  readonly title: string;
  readonly time: string;
  readonly detail?: string;
  readonly label: string;
  readonly startHours: number;
  readonly lengthHours: number;
  readonly lane: number;
  readonly lanes: number;
  readonly density: EventDensity;
  readonly onOpen: OpenFromElement;
}

export interface BarStateMark {
  readonly key: string;
  readonly state: MarkedState;
}

export interface TimeGridBar {
  readonly key: string;
  readonly tone: CalendarTone;
  readonly mark?: CalendarMark;
  readonly markLabel?: string;
  readonly marks?: readonly BarStateMark[];
  readonly title: string;
  readonly label: string;
  readonly column: number;
  readonly span: number;
  readonly lane: number;
  readonly continuesBefore: boolean;
  readonly continuesAfter: boolean;
  readonly onOpen: OpenFromElement;
}

export interface TimeGridMore {
  readonly column: number;
  readonly lane: number;
  readonly label: string;
  readonly onOpen: () => void;
}

export interface TimeGridDay {
  readonly key: string;
  readonly heading: string;
  readonly label: string;
  readonly today: boolean;
  readonly holiday?: boolean;
  readonly blocks: readonly TimeGridBlock[];
  readonly busyHours: ReadonlySet<number>;
  readonly nowHours?: number;
}

export interface MonthLine {
  readonly key: string;
  readonly tone: CalendarTone;
  readonly mark?: CalendarMark;
  readonly markLabel?: string;
  readonly marks?: readonly BarStateMark[];
  readonly title: string;
  readonly time: string;
  readonly label: string;
  readonly onOpen: OpenFromElement;
}

export interface MonthBar {
  readonly key: string;
  readonly tone: CalendarTone;
  readonly mark?: CalendarMark;
  readonly markLabel?: string;
  readonly title: string;
  readonly label: string;
  readonly column: number;
  readonly span: number;
  readonly lane: number;
  readonly continuesBefore: boolean;
  readonly continuesAfter: boolean;
  readonly onOpen: OpenFromElement;
}

export interface MonthCell {
  readonly key: string;
  readonly dayNumber: string;
  readonly label: string;
  readonly outside: boolean;
  readonly today: boolean;
  readonly holiday?: boolean;
  readonly lines: readonly MonthLine[];
  readonly onOpenDay: () => void;
  readonly onCreate: () => void;
}

export interface MonthWeek {
  readonly key: string;
  readonly cells: readonly MonthCell[];
  readonly bars: readonly MonthBar[];
}
