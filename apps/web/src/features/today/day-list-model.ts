import type { CalendarDateText, PlanOccurrence } from "@lifeos/contracts";
import { daysBetween } from "../../data";
import type { AreaName, Wording } from "../../style";
import {
  type ListGroupTone,
  type MarkedState,
  type MarkerArea,
  type StatusChipTone,
} from "../../ui";
import type { EntrySection } from "../daily-entry/EntryPanel";

export type DayLineMark = MarkedState | "watch" | "upcoming";

export interface DayLineChip {
  readonly text: string;
  readonly tone: StatusChipTone;
}

export interface DayLineProgress {
  readonly fraction: number;
  readonly text: string;
}

export type DayLineAction =
  | { readonly kind: "occurrence"; readonly occurrence: PlanOccurrence }
  | {
      readonly kind: "log";
      readonly section: EntrySection;
      readonly label: string;
    }
  | {
      readonly kind: "edit";
      readonly section: EntrySection;
      readonly label: string;
    }
  | { readonly kind: "area"; readonly area: AreaName; readonly label: string }
  | { readonly kind: "plans" };

export interface DayLine {
  readonly key: string;
  readonly mark: DayLineMark;
  readonly markLabel: string;
  readonly name: string;
  readonly area: MarkerArea;
  readonly areaLabel: string;
  readonly value: string;
  readonly flagged?: boolean;
  readonly chip?: DayLineChip;
  readonly progress?: DayLineProgress;
  readonly context?: string;
  readonly action?: DayLineAction;
  readonly uncounted?: boolean;
}

export interface DayListGroup {
  readonly key: ListGroupTone;
  readonly title: string;
  readonly count: number;
  readonly lines: readonly DayLine[];
}

export const SEPARATOR = " · ";

export function areaLabelOf(area: MarkerArea, wording: Wording): string {
  const words = wording.messages.today.list;
  const areas = wording.messages.common.areas;
  if (area === "home") {
    return words.home;
  }
  return area === "neutral" ? words.day : areas[area];
}

export function areaOf(
  area: MarkerArea,
  wording: Wording,
): Pick<DayLine, "area" | "areaLabel"> {
  return { area, areaLabel: areaLabelOf(area, wording) };
}

export function openAreaAction(
  area: AreaName,
  wording: Wording,
): DayLineAction {
  const words = wording.messages.today.list;
  const areas = wording.messages.common.areas;
  return { kind: "area", area, label: words.openArea(areas[area]) };
}

export function periodEndChip(
  today: CalendarDateText,
  periodEnd: CalendarDateText,
  wording: Wording,
): DayLineChip | undefined {
  const words = wording.messages.today.list;
  const daysLeft = daysBetween(today, periodEnd);
  if (daysLeft === 0) {
    return { text: words.endsToday, tone: "warning" };
  }
  return daysLeft === 1
    ? { text: words.endsTomorrow, tone: "neutral" }
    : undefined;
}

export function withChip(chip: DayLineChip | undefined): Pick<DayLine, "chip"> {
  return chip === undefined ? {} : { chip };
}

export function withContext(
  context: string | undefined,
): Pick<DayLine, "context"> {
  return context === undefined ? {} : { context };
}
