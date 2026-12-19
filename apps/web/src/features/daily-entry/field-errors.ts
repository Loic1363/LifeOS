import type { ApiErrorIssue } from "@lifeos/contracts";
import type { DrinkLineKey } from "./drink-lines";
import type { Wording } from "../../style";

export type FieldErrors = Readonly<Record<string, string>>;

export const OUTING_FIELDS = ["description", "start", "end", "people"] as const;

export type OutingField = (typeof OUTING_FIELDS)[number];

export const fieldKeys = {
  day: "day",
  weight: "weight",
  drinks: "drinks",
  drinkLine: (key: DrinkLineKey) => `drinks:${key}`,
  outings: "outings",
  outing: (key: number, field: OutingField) =>
    `outings:${String(key)}:${field}`,
  mood: "mood",
  energy: "energy",
  memo: "memo",
} as const;

const DIRECT_FIELDS: Readonly<Record<string, string>> = {
  weightKg: fieldKeys.weight,
  drinks: fieldKeys.drinks,
  outings: fieldKeys.outings,
  mood: fieldKeys.mood,
  energy: fieldKeys.energy,
  memo: fieldKeys.memo,
};

const DRINK_LINE_PATH = /^drinks\.(\d+)(\.|$)/;
const DRINK_TIMES_PATH = /^drinkTimes(\.|$)/;
const OUTING_PATH = /^outings\.(\d+)(?:\.([a-zA-Z]+))?(\.|$)/;

function isOutingField(name: string | undefined): name is OutingField {
  return OUTING_FIELDS.some((field) => field === name);
}

function outingFieldOf(
  path: string,
  outingKeys: readonly number[],
): string | null {
  const match = OUTING_PATH.exec(path);
  if (match === null) {
    return null;
  }
  const key = outingKeys[Number(match[1])];
  const name = match[2];
  return key === undefined
    ? fieldKeys.outings
    : fieldKeys.outing(key, isOutingField(name) ? name : "description");
}

function fieldOf(
  path: string,
  lineKeys: readonly DrinkLineKey[],
  outingKeys: readonly number[],
): string {
  const servingIndex = DRINK_LINE_PATH.exec(path)?.[1];
  if (servingIndex !== undefined) {
    const key = lineKeys[Number(servingIndex)];
    return key === undefined ? fieldKeys.drinks : fieldKeys.drinkLine(key);
  }
  if (DRINK_TIMES_PATH.test(path)) {
    return fieldKeys.drinks;
  }
  return (
    outingFieldOf(path, outingKeys) ?? DIRECT_FIELDS[path] ?? fieldKeys.day
  );
}

export function toFieldErrors(
  issues: readonly ApiErrorIssue[],
  lineKeys: readonly DrinkLineKey[],
  outingKeys: readonly number[],
  { messages }: Wording,
): FieldErrors {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const field = fieldOf(issue.path, lineKeys, outingKeys);
    errors[field] ??= messages.common.refusedValue(issue.message);
  }
  return errors;
}
