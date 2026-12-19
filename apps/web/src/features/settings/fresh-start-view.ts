import {
  RESET_CATEGORIES,
  RESET_CONFIRMATION,
  RESET_UNDO_DAYS,
  WEIGHT_KG_MAX,
  WEIGHT_KG_MIN,
  type FreshStartReset,
  type FreshStartResponse,
  type ResetCategory,
} from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import type { Wording } from "../../style";
import type { OptionItem } from "../../ui";
import { parseDecimal } from "../daily-entry/day-draft";

export type CategoryChoice = Readonly<Record<ResetCategory, boolean>>;

export const EVERY_CATEGORY: CategoryChoice = {
  drinks: true,
  outings: true,
  gym: true,
  daily: true,
  milestones: true,
  plans: true,
};

export function categoryOptions(
  choice: CategoryChoice,
  { messages }: Wording,
): OptionItem[] {
  return RESET_CATEGORIES.map((category) => ({
    key: category,
    title: messages.freshStart.categories[category].title,
    description: messages.freshStart.categories[category].description,
    checked: choice[category],
  }));
}

export function isResetCategory(key: string): key is ResetCategory {
  return RESET_CATEGORIES.some((category) => category === key);
}

export function chosenCategories(choice: CategoryChoice): ResetCategory[] {
  return RESET_CATEGORIES.filter((category) => choice[category]);
}

export function chosenTitles(
  categories: readonly ResetCategory[],
  { messages }: Wording,
): readonly string[] {
  return categories.map(
    (category) => messages.freshStart.categories[category].title,
  );
}

export function weightOf(text: string): number | null {
  const value = parseDecimal(text);
  return value === null || value < WEIGHT_KG_MIN || value > WEIGHT_KG_MAX
    ? null
    : value;
}

export function weightError(
  text: string,
  { messages }: Wording,
): string | undefined {
  return text.trim() === "" || weightOf(text) !== null
    ? undefined
    : messages.freshStart.weightBetween(WEIGHT_KG_MIN, WEIGHT_KG_MAX);
}

function dayText(date: string, { formats }: Wording): string {
  return formats.formatLongDate(toLocalDate(date));
}

export function weightHint(
  { lastWeight, missingWeightDays }: FreshStartResponse,
  wording: Wording,
): string {
  const words = wording.messages.freshStart;
  if (lastWeight === null) {
    return words.noEarlierWeight;
  }
  const last = words.lastWeight(
    wording.formats.formatWeight(lastWeight.weightKg),
    dayText(lastWeight.date, wording),
  );
  return missingWeightDays === 0
    ? last
    : `${last} ${words.daysToEstimate(missingWeightDays)}`;
}

export function estimateSummary(
  { lastWeight, missingWeightDays }: FreshStartResponse,
  weightKg: number,
  wording: Wording,
): string {
  const words = wording.messages.freshStart;
  const today = words.todayWeightIs(wording.formats.formatWeight(weightKg));
  return lastWeight === null || missingWeightDays === 0
    ? today
    : `${today} ${words.estimatedBetween(missingWeightDays, dayText(lastWeight.date, wording))}`;
}

export function canConfirmReset(
  confirmation: string,
  password: string,
): boolean {
  return confirmation === RESET_CONFIRMATION && password !== "";
}

export function startDateText(
  reset: FreshStartReset,
  wording: Wording,
): string {
  return wording.messages.freshStart.countsFrom(
    dayText(reset.startDate, wording),
  );
}

export function resetSummary(reset: FreshStartReset, wording: Wording): string {
  const words = wording.messages.freshStart;
  const titles = chosenTitles(reset.categories, wording);
  const deleted =
    titles.length === 0 ? words.nothingWasDeleted : words.wasReset(titles);
  return reset.estimatedDays === 0
    ? deleted
    : `${deleted} ${words.gotEstimated(reset.estimatedDays)}`;
}

export function undoText(
  { undo }: FreshStartReset,
  { messages, formats }: Wording,
): string {
  const words = messages.freshStart;
  switch (undo.state) {
    case "available":
      return words.undoUntil(formats.formatFileDate(new Date(undo.until)));
    case "expired":
      return words.undoExpired(RESET_UNDO_DAYS);
    case "unavailable":
      return words.undoUnavailable(undo.reason ?? "");
  }
}

export function undoWarning(
  reset: FreshStartReset,
  { messages, formats }: Wording,
): string {
  return messages.freshStart.undoWarning(
    formats.formatFileDate(new Date(reset.backup.createdAt)),
  );
}

export function lastResetStatus(
  reset: FreshStartReset | null,
  wording: Wording,
): string {
  const words = wording.messages.freshStart;
  return reset === null
    ? words.never
    : words.performed(
        wording.formats.formatFileDate(new Date(reset.performedAt)),
        startDateText(reset, wording),
        resetSummary(reset, wording),
      );
}

export function lastResetAction(
  reset: FreshStartReset | null,
  wording: Wording,
): string | null {
  return reset === null ? null : undoText(reset, wording);
}
