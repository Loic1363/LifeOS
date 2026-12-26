import type {
  CalendarDateText,
  PlanHeadlineCode,
  WeightPlanResponse,
} from "@lifeos/contracts";
import { daysBetween } from "../../../../data";
import type { Wording } from "../../../../style";
import type { ValueTone } from "../../../../ui";
import { targetOf } from "../../body-view";
import { trendWantedSign } from "./body-trend";

export const NO_VALUE = "–";

const TENTHS = 10;
const DAYS_PER_WEEK = 7;

export function tenthsOf(kg: number): number {
  return Math.round(kg * TENTHS) / TENTHS;
}

export function kgText(kg: number, { formats }: Wording): string {
  return formats.formatWeight(tenthsOf(kg));
}

export function kgValue(kg: number, { formats }: Wording): string {
  return formats.weightParts(tenthsOf(kg)).value;
}

export function changeText(kg: number, { formats }: Wording): string {
  return formats.formatWeightChange(tenthsOf(kg));
}

export function changeValue(kg: number, { formats }: Wording): string {
  return formats.weightChangeParts(tenthsOf(kg)).value;
}

export function wantedSignOf(plan: WeightPlanResponse): number {
  return trendWantedSign(plan.journey.startWeightKg, targetOf(plan));
}

export function toneOfChange(kg: number, wanted: number): ValueTone {
  const change = tenthsOf(kg);
  if (change === 0 || wanted === 0) {
    return "even";
  }
  return Math.sign(change) === wanted ? "better" : "worse";
}

export function headlineTextOf(
  code: PlanHeadlineCode,
  { messages }: Wording,
): string {
  return messages.studioBodyTabs.headlines[code];
}

export function weeksLeftOf(
  today: CalendarDateText,
  targetDate: CalendarDateText,
): number | null {
  const days = daysBetween(today, targetDate);
  return days < 0 ? null : Math.ceil(days / DAYS_PER_WEEK);
}

export function weeksLeftText(
  today: CalendarDateText,
  targetDate: CalendarDateText,
  { messages }: Wording,
): string {
  const words = messages.studioBodyTabs;
  const weeks = weeksLeftOf(today, targetDate);
  return weeks === null ? words.datePassed : words.weeksLeft(weeks);
}
