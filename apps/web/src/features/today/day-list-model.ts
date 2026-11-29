import type { CalendarDateText, PlanOccurrence } from "@lifeos/contracts";
import { daysBetween } from "../../data";
import type { AreaName } from "../../style";
import {
  areaLabels,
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

export const HOME_LABEL = "Home";
export const DAY_LABEL = "Day";
export const SEPARATOR = " · ";

export function areaLabelOf(area: MarkerArea): string {
  if (area === "home") {
    return HOME_LABEL;
  }
  return area === "neutral" ? DAY_LABEL : areaLabels[area];
}

export function areaOf(area: MarkerArea): Pick<DayLine, "area" | "areaLabel"> {
  return { area, areaLabel: areaLabelOf(area) };
}

export function openAreaAction(area: AreaName): DayLineAction {
  return { kind: "area", area, label: `Open ${areaLabels[area]}` };
}

export const ENDS_TODAY = "Ends today";
export const ENDS_TOMORROW = "Ends tomorrow";

export function periodEndChip(
  today: CalendarDateText,
  periodEnd: CalendarDateText,
): DayLineChip | undefined {
  const daysLeft = daysBetween(today, periodEnd);
  if (daysLeft === 0) {
    return { text: ENDS_TODAY, tone: "warning" };
  }
  return daysLeft === 1 ? { text: ENDS_TOMORROW, tone: "neutral" } : undefined;
}

export function withChip(chip: DayLineChip | undefined): Pick<DayLine, "chip"> {
  return chip === undefined ? {} : { chip };
}

export function withContext(
  context: string | undefined,
): Pick<DayLine, "context"> {
  return context === undefined ? {} : { context };
}
