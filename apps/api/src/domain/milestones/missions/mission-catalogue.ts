import {
  type Issue,
  type Validated,
  invalid,
  issue,
  valid,
} from "../../validation/issue.js";
import {
  ACHIEVEMENT_CATEGORIES,
  type AchievementCategory,
} from "../achievements/achievement.js";
import { type Parameters, parameterFault } from "../achievements/parameters.js";
import {
  MISSION_FAMILIES,
  MISSION_GOALS,
  MISSION_PERIODS,
  type MissionAmount,
  type MissionBonuses,
  type MissionCatalogue,
  type MissionDefinition,
  type MissionFamily,
  type MissionPeriod,
} from "./mission.js";
import { MISSION_FAMILY_RULES } from "./mission-families.js";

export const MISSION_CATALOGUE_NAME = "missions catalogue";
export const MISSION_ID_MAX_LENGTH = 80;
export const MISSION_NAME_MAX_LENGTH = 80;

const MISSION_ID_TEXT = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const CATALOGUE_FIELDS = ["bonus", "missions"];
const ENTRY_FIELDS = [
  "id",
  "period",
  "category",
  "name",
  "family",
  "parameters",
  "amount",
  "coins",
];
const AMOUNT_FAULT = `amount must be a number above 0, or { "goal": one of ${MISSION_GOALS.join(", ")} }`;

type Fields = Readonly<Record<string, unknown>>;

interface RawEntry {
  readonly id?: unknown;
  readonly period?: unknown;
  readonly category?: unknown;
  readonly name?: unknown;
  readonly family?: unknown;
  readonly parameters?: unknown;
  readonly amount?: unknown;
  readonly coins?: unknown;
}

function isFields(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isRawEntry(value: unknown): value is RawEntry {
  return isFields(value);
}

function isOneOf<Option extends string>(
  options: readonly Option[],
  value: unknown,
): value is Option {
  return (
    typeof value === "string" && options.some((option) => option === value)
  );
}

function isName(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.trim().length <= MISSION_NAME_MAX_LENGTH
  );
}

function isCoins(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function isBonus(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function entryLabel(position: number, entry: unknown): string {
  const id =
    isRawEntry(entry) && typeof entry.id === "string" ? entry.id : null;
  const number = `entry ${String(position + 1)}`;
  return id === null ? number : `${number} "${id}"`;
}

function amountOf(amount: unknown): MissionAmount | null {
  if (typeof amount === "number") {
    return Number.isFinite(amount) && amount > 0
      ? { kind: "fixed", value: amount }
      : null;
  }
  return isFields(amount) &&
    Object.keys(amount).length === 1 &&
    isOneOf(MISSION_GOALS, amount["goal"])
    ? { kind: "goal", goal: amount["goal"] }
    : null;
}

function parameterFaults(
  family: MissionFamily,
  parameters: Fields,
): readonly string[] {
  const rules = MISSION_FAMILY_RULES[family].parameters;
  return Object.entries(parameters).flatMap(([name, value]) => {
    const rule = rules[name];
    if (rule === undefined) {
      return [`parameter "${name}" is not known to the family "${family}"`];
    }
    const fault = parameterFault(rule, value);
    return fault === null ? [] : [`parameter "${name}" ${fault}`];
  });
}

function entryFaults(entry: RawEntry): string[] {
  const faults: string[] = Object.keys(entry)
    .filter((field) => !ENTRY_FIELDS.includes(field))
    .map((field) => `unknown field "${field}"`);
  if (
    typeof entry.id !== "string" ||
    !MISSION_ID_TEXT.test(entry.id) ||
    entry.id.length > MISSION_ID_MAX_LENGTH
  ) {
    faults.push(
      `id must be lower-case words joined by hyphens, at most ${String(MISSION_ID_MAX_LENGTH)} characters`,
    );
  }
  if (!isOneOf(MISSION_PERIODS, entry.period)) {
    faults.push(`period must be one of ${MISSION_PERIODS.join(", ")}`);
  }
  if (!isOneOf(ACHIEVEMENT_CATEGORIES, entry.category)) {
    faults.push(`category must be one of ${ACHIEVEMENT_CATEGORIES.join(", ")}`);
  }
  if (!isName(entry.name)) {
    faults.push(
      `name must be a text of at most ${String(MISSION_NAME_MAX_LENGTH)} characters`,
    );
  }
  if (!isOneOf(MISSION_FAMILIES, entry.family)) {
    faults.push(`family must be one of ${MISSION_FAMILIES.join(", ")}`);
  }
  const amount = amountOf(entry.amount);
  if (amount === null) {
    faults.push(AMOUNT_FAULT);
  } else if (amount.kind === "goal" && entry.period === "day") {
    faults.push("an amount from a weekly goal is only for a weekly mission");
  }
  if (!isCoins(entry.coins)) {
    faults.push("coins must be a whole number above 0");
  }
  if (entry.parameters !== undefined) {
    if (!isFields(entry.parameters)) {
      faults.push("parameters must be an object");
    } else if (isOneOf(MISSION_FAMILIES, entry.family)) {
      faults.push(...parameterFaults(entry.family, entry.parameters));
    }
  }
  return faults;
}

function definitionOf(
  entry: RawEntry,
  amount: MissionAmount,
): MissionDefinition {
  return {
    id: entry.id as string,
    period: entry.period as MissionPeriod,
    category: entry.category as AchievementCategory,
    name: (entry.name as string).trim(),
    family: entry.family as MissionFamily,
    parameters: (entry.parameters ?? {}) as Parameters,
    amount,
    coins: entry.coins as number,
  };
}

function bonusFaults(bonus: unknown): readonly string[] {
  if (!isFields(bonus)) {
    return ["must be an object with day and week"];
  }
  return [
    ...Object.keys(bonus)
      .filter((field) => !isOneOf(MISSION_PERIODS, field))
      .map((field) => `unknown field "${field}"`),
    ...MISSION_PERIODS.filter((period) => !isBonus(bonus[period])).map(
      (period) => `${period} must be a whole number of 0 or more`,
    ),
  ];
}

export function parseMissionCatalogue(
  content: unknown,
): Validated<MissionCatalogue> {
  if (!isFields(content)) {
    return invalid([issue([], "must be an object with bonus and missions")]);
  }
  const issues: Issue[] = Object.keys(content)
    .filter((field) => !CATALOGUE_FIELDS.includes(field))
    .map((field) => issue([], `unknown field "${field}"`));
  issues.push(
    ...bonusFaults(content["bonus"]).map((fault) => issue(["bonus"], fault)),
  );
  const entries = content["missions"];
  if (!Array.isArray(entries)) {
    return invalid([...issues, issue(["missions"], "must be a list")]);
  }
  const definitions: MissionDefinition[] = [];
  const ids = new Set<string>();
  entries.forEach((entry: unknown, position) => {
    const label = entryLabel(position, entry);
    if (!isRawEntry(entry)) {
      issues.push(issue([label], "must be an object"));
      return;
    }
    const faults = entryFaults(entry);
    if (typeof entry.id === "string" && ids.has(entry.id)) {
      faults.push("id is already used by an earlier entry");
    }
    if (typeof entry.id === "string") {
      ids.add(entry.id);
    }
    const amount = amountOf(entry.amount);
    if (faults.length === 0 && amount !== null) {
      definitions.push(definitionOf(entry, amount));
    }
    issues.push(...faults.map((fault) => issue([label], fault)));
  });
  return issues.length === 0
    ? valid({
        bonus: content["bonus"] as MissionBonuses,
        missions: definitions,
      })
    : invalid(issues);
}

export function missionCatalogueFaultMessage(fault: Issue): string {
  return (
    [MISSION_CATALOGUE_NAME, ...fault.path].join(", ") + `: ${fault.message}`
  );
}
