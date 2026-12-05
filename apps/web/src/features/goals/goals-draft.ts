import type {
  ApiErrorIssue,
  GoalsInput,
  GoalsResponse,
} from "@lifeos/contracts";
import { MINUS_SIGN } from "../../style";

export interface GoalsDraft {
  readonly weeklyDrinkLimit: string;
  readonly weeklyAlcoholFreeDays: string;
  readonly weeklyRunningKm: string;
  readonly weeklyEnglishEpisodes: string;
  readonly weeklyEnglishHours: string;
  readonly weeklyPagesRead: string;
  readonly weeklyNewSenses: string;
  readonly weeklyOutings: string;
  readonly weeklyGymSessions: string;
  readonly planStartDate: string;
  readonly planStartWeightKg: string;
  readonly targetWeightKg: string;
  readonly targetWeightDate: string;
  readonly weeklyWeightChangeKg: string;
}

export type GoalField = keyof GoalsDraft;

export type GoalErrors = Readonly<Partial<Record<GoalField | "goals", string>>>;

const WHOLE_UP_TO_99 = /^\d{0,2}$/;
const WHOLE_UP_TO_999 = /^\d{0,3}$/;
const WHOLE_UP_TO_9999 = /^\d{0,4}$/;
const ONE_DIGIT = /^\d?$/;
const ONE_DECIMAL = /^\d{0,3}([.,]\d?)?$/;
const TWO_DECIMALS = /^\d{0,3}([.,]\d{0,2})?$/;
const SIGNED_TWO_DECIMALS = /^[-+−]?\d?([.,]\d{0,2})?$/;
const ANY_TEXT = /^.*$/;

const FIELD_PATTERNS: Readonly<Record<GoalField, RegExp>> = {
  weeklyDrinkLimit: WHOLE_UP_TO_99,
  weeklyAlcoholFreeDays: ONE_DIGIT,
  weeklyRunningKm: ONE_DECIMAL,
  weeklyEnglishEpisodes: WHOLE_UP_TO_99,
  weeklyEnglishHours: ONE_DECIMAL,
  weeklyPagesRead: WHOLE_UP_TO_9999,
  weeklyNewSenses: WHOLE_UP_TO_999,
  weeklyOutings: WHOLE_UP_TO_99,
  weeklyGymSessions: ONE_DIGIT,
  planStartDate: ANY_TEXT,
  planStartWeightKg: TWO_DECIMALS,
  targetWeightKg: TWO_DECIMALS,
  targetWeightDate: ANY_TEXT,
  weeklyWeightChangeKg: SIGNED_TWO_DECIMALS,
};

const GOAL_FIELDS = Object.keys(FIELD_PATTERNS) as GoalField[];

export const TARGET_DATE_TOO_EARLY = "Must be after the start date";

export function isGoalText(field: GoalField, text: string): boolean {
  return FIELD_PATTERNS[field].test(text);
}

function numberText(value: number | null): string {
  return value === null ? "" : String(value).replace("-", MINUS_SIGN);
}

function parseNumber(text: string): number | null {
  const plain = text.trim().replace(MINUS_SIGN, "-").replace(",", ".");
  const value = Number(plain);
  return plain === "" || Number.isNaN(value) ? null : value;
}

function parseDate(text: string): string | null {
  return text === "" ? null : text;
}

export function draftOfGoals(goals: GoalsResponse): GoalsDraft {
  return {
    weeklyDrinkLimit: numberText(goals.weeklyDrinkLimit),
    weeklyAlcoholFreeDays: numberText(goals.weeklyAlcoholFreeDays),
    weeklyRunningKm: numberText(goals.weeklyRunningKm),
    weeklyEnglishEpisodes: numberText(goals.weeklyEnglishEpisodes),
    weeklyEnglishHours: numberText(goals.weeklyEnglishHours),
    weeklyPagesRead: numberText(goals.weeklyPagesRead),
    weeklyNewSenses: numberText(goals.weeklyNewSenses),
    weeklyOutings: numberText(goals.weeklyOutings),
    weeklyGymSessions: numberText(goals.weeklyGymSessions),
    planStartDate: goals.planStartDate ?? "",
    planStartWeightKg: numberText(goals.planStartWeightKg),
    targetWeightKg: numberText(goals.targetWeightKg),
    targetWeightDate: goals.targetWeightDate ?? "",
    weeklyWeightChangeKg: numberText(goals.weeklyWeightChangeKg),
  };
}

export function toGoalsInput(draft: GoalsDraft): GoalsInput {
  return {
    weeklyDrinkLimit: parseNumber(draft.weeklyDrinkLimit),
    weeklyAlcoholFreeDays: parseNumber(draft.weeklyAlcoholFreeDays),
    weeklyRunningKm: parseNumber(draft.weeklyRunningKm),
    weeklyEnglishEpisodes: parseNumber(draft.weeklyEnglishEpisodes),
    weeklyEnglishHours: parseNumber(draft.weeklyEnglishHours),
    weeklyPagesRead: parseNumber(draft.weeklyPagesRead),
    weeklyNewSenses: parseNumber(draft.weeklyNewSenses),
    weeklyOutings: parseNumber(draft.weeklyOutings),
    weeklyGymSessions: parseNumber(draft.weeklyGymSessions),
    planStartDate: parseDate(draft.planStartDate),
    planStartWeightKg: parseNumber(draft.planStartWeightKg),
    targetWeightKg: parseNumber(draft.targetWeightKg),
    targetWeightDate: parseDate(draft.targetWeightDate),
    weeklyWeightChangeKg: parseNumber(draft.weeklyWeightChangeKg),
  };
}

export function heldBackErrors(draft: GoalsDraft): GoalErrors {
  const { planStartDate, targetWeightDate } = draft;
  return planStartDate !== "" &&
    targetWeightDate !== "" &&
    targetWeightDate <= planStartDate
    ? { targetWeightDate: TARGET_DATE_TOO_EARLY }
    : {};
}

function isGoalField(path: string): path is GoalField {
  return GOAL_FIELDS.some((field) => field === path);
}

export function toGoalErrors(issues: readonly ApiErrorIssue[]): GoalErrors {
  const errors: Partial<Record<GoalField | "goals", string>> = {};
  for (const issue of issues) {
    const field = isGoalField(issue.path) ? issue.path : "goals";
    errors[field] ??= issue.message;
  }
  return errors;
}
