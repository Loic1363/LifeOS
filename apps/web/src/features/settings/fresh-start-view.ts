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
import { formatFileDate, formatLongDate, formatWeight } from "../../style";
import type { OptionItem } from "../../ui";
import { parseDecimal } from "../daily-entry/day-draft";

export const FRESH_START_TITLE = "Fresh start";
export const FRESH_START_DESCRIPTION =
  "Start counting again from today. LifeOS deletes the statistics you choose, restarts the score from today and completes your weight curve up to today's weight. Your library, your Garmin data, your calendars, your routines, your goals, your weight history and your settings are always kept.";
export const CATEGORIES_LABEL = "What to reset";
export const WEIGHT_LABEL = "Today's weight";
export const CONTINUE_LABEL = "Continue";
export const CONFIRM_TITLE = "Start fresh from today?";
export const CONFIRM_LABEL = "Reset and start fresh";
export const CONFIRMATION_FIELD_LABEL = `Type ${RESET_CONFIRMATION} to confirm`;
export const BACKUP_FIRST_TEXT =
  "A backup of everything is taken first. Nothing is deleted if it fails.";
export const UNDO_POSSIBLE_TEXT = `You can undo the fresh start for ${String(RESET_UNDO_DAYS)} days, from this section.`;
export const NOTHING_DELETED_TEXT =
  "No statistic is deleted: LifeOS only counts from today.";
export const UNDO_LABEL = "Undo the reset";
export const UNDO_TITLE = "Undo the fresh start?";
export const UNDO_CONFIRM_LABEL = "Restore the backup and undo";
export const RESULT_TITLE = "Fresh start done";
export const LAST_RESET_TITLE = "Last fresh start";

interface CategoryWords {
  readonly title: string;
  readonly description: string;
}

export const CATEGORY_WORDS: Readonly<Record<ResetCategory, CategoryWords>> = {
  drinks: {
    title: "Drinks and alcohol",
    description:
      "Deletes every drink, drink time and alcohol-free period. Keeps your alcohol goals.",
  },
  outings: {
    title: "Outings",
    description: "Deletes every outing. Keeps the names of the people you saw.",
  },
  gym: {
    title: "Gym sessions",
    description:
      "Deletes every logged workout and its sets. Keeps your routines and exercises.",
  },
  daily: {
    title: "Other daily entries",
    description: "Deletes mood, energy and memos. Keeps every weight.",
  },
  milestones: {
    title: "Milestones",
    description:
      "Restarts at level 1 with no achievement and no coin. Experience, achievements and missions count again from tomorrow.",
  },
  plans: {
    title: "Routines history",
    description:
      "Deletes what was done, declined, postponed and missed. Keeps your routines, which count again from today.",
  },
};

export type CategoryChoice = Readonly<Record<ResetCategory, boolean>>;

export const EVERY_CATEGORY: CategoryChoice = {
  drinks: true,
  outings: true,
  gym: true,
  daily: true,
  milestones: true,
  plans: true,
};

export function categoryOptions(choice: CategoryChoice): OptionItem[] {
  return RESET_CATEGORIES.map((category) => ({
    key: category,
    title: CATEGORY_WORDS[category].title,
    description: CATEGORY_WORDS[category].description,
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
): readonly string[] {
  return categories.map((category) => CATEGORY_WORDS[category].title);
}

export function weightOf(text: string): number | null {
  const value = parseDecimal(text);
  return value === null || value < WEIGHT_KG_MIN || value > WEIGHT_KG_MAX
    ? null
    : value;
}

export function weightError(text: string): string | undefined {
  return text.trim() === "" || weightOf(text) !== null
    ? undefined
    : `Enter a weight between ${String(WEIGHT_KG_MIN)} and ${String(WEIGHT_KG_MAX)} kg.`;
}

function daysText(days: number): string {
  return days === 1 ? "1 day" : `${String(days)} days`;
}

function dayText(date: string): string {
  return formatLongDate(toLocalDate(date));
}

export function weightHint(state: FreshStartResponse): string {
  const { lastWeight, missingWeightDays } = state;
  if (lastWeight === null) {
    return "No weight was recorded before today: today's weight will be the first.";
  }
  const last = `Last recorded weight: ${formatWeight(lastWeight.weightKg)} on ${dayText(lastWeight.date)}.`;
  return missingWeightDays === 0
    ? last
    : `${last} The ${daysText(missingWeightDays)} since then get an estimated weight, shown as estimated.`;
}

export function estimateSummary(
  state: FreshStartResponse,
  weightKg: number,
): string {
  const today = `Today's weight: ${formatWeight(weightKg)}.`;
  return state.lastWeight === null || state.missingWeightDays === 0
    ? today
    : `${today} ${daysText(state.missingWeightDays)} between ${dayText(state.lastWeight.date)} and today get an estimated weight.`;
}

export function canConfirmReset(
  confirmation: string,
  password: string,
): boolean {
  return confirmation === RESET_CONFIRMATION && password !== "";
}

export function startDateText(reset: FreshStartReset): string {
  return `LifeOS counts from ${dayText(reset.startDate)}.`;
}

export function resetSummary(reset: FreshStartReset): string {
  const titles = chosenTitles(reset.categories);
  const deleted =
    titles.length === 0
      ? "Nothing was deleted."
      : `Reset: ${titles.join(", ").toLowerCase()}.`;
  const estimated =
    reset.estimatedDays === 0
      ? ""
      : ` ${daysText(reset.estimatedDays)} got an estimated weight.`;
  return `${deleted}${estimated}`;
}

export function undoText(reset: FreshStartReset): string {
  switch (reset.undo.state) {
    case "available":
      return `You can undo it until ${formatFileDate(new Date(reset.undo.until))}.`;
    case "expired":
      return `It can no longer be undone: more than ${String(RESET_UNDO_DAYS)} days have passed.`;
    case "unavailable":
      return `It cannot be undone right now. ${reset.undo.reason ?? ""}`.trim();
  }
}

export function undoWarning(reset: FreshStartReset): string {
  const backup = formatFileDate(new Date(reset.backup.createdAt));
  return `Undoing restores the backup of ${backup}, taken just before the fresh start. Everything entered in LifeOS since ${backup} will be lost from LifeOS. It is kept in a backup taken just before the restore, so it can still be recovered from the command line.`;
}

export function lastResetStatus(reset: FreshStartReset | null): string {
  return reset === null
    ? "No fresh start was done on this installation."
    : `${formatFileDate(new Date(reset.performedAt))}: ${startDateText(reset)} ${resetSummary(reset)}`;
}

export function lastResetAction(reset: FreshStartReset | null): string | null {
  return reset === null ? null : undoText(reset);
}
