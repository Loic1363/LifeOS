import type {
  ApiErrorIssue,
  GoalsInput,
  GoalsResponse,
} from "@lifeos/contracts";
import { MINUS_SIGN, type Wording } from "../../style";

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

export function isGoalText(field: GoalField, text: string): boolean {
  return FIELD_PATTERNS[field].test(text);
}

function numberText(value: number | null, wording: Wording): string {
  return value === null
    ? ""
    : wording.formats.formatFieldNumber(value).replace("-", MINUS_SIGN);
}

function parseNumber(text: string): number | null {
  const plain = text.trim().replace(MINUS_SIGN, "-").replace(",", ".");
  const value = Number(plain);
  return plain === "" || Number.isNaN(value) ? null : value;
}

function parseDate(text: string): string | null {
  return text === "" ? null : text;
}

export function draftOfGoals(
  goals: GoalsResponse,
  wording: Wording,
): GoalsDraft {
  return {
    weeklyDrinkLimit: numberText(goals.weeklyDrinkLimit, wording),
    weeklyAlcoholFreeDays: numberText(goals.weeklyAlcoholFreeDays, wording),
    weeklyRunningKm: numberText(goals.weeklyRunningKm, wording),
    weeklyEnglishEpisodes: numberText(goals.weeklyEnglishEpisodes, wording),
    weeklyEnglishHours: numberText(goals.weeklyEnglishHours, wording),
    weeklyPagesRead: numberText(goals.weeklyPagesRead, wording),
    weeklyNewSenses: numberText(goals.weeklyNewSenses, wording),
    weeklyOutings: numberText(goals.weeklyOutings, wording),
    weeklyGymSessions: numberText(goals.weeklyGymSessions, wording),
    planStartDate: goals.planStartDate ?? "",
    planStartWeightKg: numberText(goals.planStartWeightKg, wording),
    targetWeightKg: numberText(goals.targetWeightKg, wording),
    targetWeightDate: goals.targetWeightDate ?? "",
    weeklyWeightChangeKg: numberText(goals.weeklyWeightChangeKg, wording),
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

export function heldBackErrors(
  draft: GoalsDraft,
  { messages }: Wording,
): GoalErrors {
  const { planStartDate, targetWeightDate } = draft;
  return planStartDate !== "" &&
    targetWeightDate !== "" &&
    targetWeightDate <= planStartDate
    ? { targetWeightDate: messages.goals.targetDateTooEarly }
    : {};
}

function isGoalField(path: string): path is GoalField {
  return GOAL_FIELDS.some((field) => field === path);
}

export function toGoalErrors(
  issues: readonly ApiErrorIssue[],
  { messages }: Wording,
): GoalErrors {
  const errors: Partial<Record<GoalField | "goals", string>> = {};
  for (const issue of issues) {
    const field = isGoalField(issue.path) ? issue.path : "goals";
    errors[field] ??= messages.common.refusedValue(issue.message);
  }
  return errors;
}
