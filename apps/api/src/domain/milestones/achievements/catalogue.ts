import { ACHIEVEMENT_TIERS, type AchievementTier } from "../experience.js";
import {
  type Issue,
  type Validated,
  invalid,
  issue,
  valid,
} from "../../validation/issue.js";
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_FAMILIES,
  type AchievementCategory,
  type AchievementDefinition,
  type AchievementFamily,
  SINGLE_TIER_DEFAULT,
  type TierThreshold,
} from "./achievement.js";
import { FAMILY_RULES } from "./family-rules.js";
import { type Parameters, parameterFault } from "./parameters.js";

export const CATALOGUE_NAME = "achievements catalogue";
export const ACHIEVEMENT_ID_MAX_LENGTH = 80;

const ACHIEVEMENT_ID_TEXT = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const ENTRY_FIELDS = [
  "id",
  "family",
  "category",
  "name",
  "description",
  "tiers",
  "tier",
  "parameters",
];
const TIERS_FAULT = "tiers must be five increasing numbers, or one number";

type Fields = Readonly<Record<string, unknown>>;

interface RawEntry {
  readonly id?: unknown;
  readonly family?: unknown;
  readonly category?: unknown;
  readonly name?: unknown;
  readonly description?: unknown;
  readonly tiers?: unknown;
  readonly tier?: unknown;
  readonly parameters?: unknown;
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

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function entryLabel(position: number, entry: unknown): string {
  const id =
    isRawEntry(entry) && typeof entry.id === "string" ? entry.id : null;
  const number = `entry ${String(position + 1)}`;
  return id === null ? number : `${number} "${id}"`;
}

function thresholdsOf(tiers: unknown): readonly number[] | null {
  if (
    !Array.isArray(tiers) ||
    !(tiers.length === 1 || tiers.length === ACHIEVEMENT_TIERS.length)
  ) {
    return null;
  }
  const thresholds = tiers.filter(
    (threshold, index): threshold is number =>
      typeof threshold === "number" &&
      Number.isFinite(threshold) &&
      threshold > 0 &&
      (index === 0 || threshold > Number(tiers[index - 1])),
  );
  return thresholds.length === tiers.length ? thresholds : null;
}

function tiersOf(
  thresholds: readonly number[],
  single: AchievementTier,
): readonly TierThreshold[] {
  return thresholds.length === 1
    ? [{ tier: single, threshold: thresholds[0] ?? 0 }]
    : thresholds.map((threshold, index) => ({
        tier: ACHIEVEMENT_TIERS[index] ?? single,
        threshold,
      }));
}

function parameterFaults(
  family: AchievementFamily,
  parameters: Fields,
): readonly string[] {
  const rules = FAMILY_RULES[family].parameters;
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
    !ACHIEVEMENT_ID_TEXT.test(entry.id) ||
    entry.id.length > ACHIEVEMENT_ID_MAX_LENGTH
  ) {
    faults.push(
      `id must be lower-case words joined by hyphens, at most ${String(ACHIEVEMENT_ID_MAX_LENGTH)} characters`,
    );
  }
  if (!isOneOf(ACHIEVEMENT_FAMILIES, entry.family)) {
    faults.push(`family must be one of ${ACHIEVEMENT_FAMILIES.join(", ")}`);
  }
  if (!isOneOf(ACHIEVEMENT_CATEGORIES, entry.category)) {
    faults.push(`category must be one of ${ACHIEVEMENT_CATEGORIES.join(", ")}`);
  }
  if (!isText(entry.name)) {
    faults.push("name must be a text");
  }
  if (!isText(entry.description)) {
    faults.push("description must be a text");
  }
  const thresholds = thresholdsOf(entry.tiers);
  if (thresholds === null) {
    faults.push(TIERS_FAULT);
  }
  if (entry.tier !== undefined) {
    if (!isOneOf(ACHIEVEMENT_TIERS, entry.tier)) {
      faults.push(`tier must be one of ${ACHIEVEMENT_TIERS.join(", ")}`);
    } else if (thresholds !== null && thresholds.length > 1) {
      faults.push("tier is only for an achievement with one number in tiers");
    }
  }
  if (entry.parameters !== undefined) {
    if (!isFields(entry.parameters)) {
      faults.push("parameters must be an object");
    } else if (isOneOf(ACHIEVEMENT_FAMILIES, entry.family)) {
      faults.push(...parameterFaults(entry.family, entry.parameters));
    }
  }
  return faults;
}

function definitionOf(entry: RawEntry): AchievementDefinition {
  return {
    id: entry.id as string,
    family: entry.family as AchievementFamily,
    category: entry.category as AchievementCategory,
    name: (entry.name as string).trim(),
    description: (entry.description as string).trim(),
    tiers: tiersOf(
      thresholdsOf(entry.tiers) ?? [],
      (entry.tier as AchievementTier | undefined) ?? SINGLE_TIER_DEFAULT,
    ),
    parameters: (entry.parameters ?? {}) as Parameters,
  };
}

export function parseCatalogue(
  content: unknown,
): Validated<readonly AchievementDefinition[]> {
  if (!Array.isArray(content)) {
    return invalid([issue([], "must be a list of achievements")]);
  }
  const issues: Issue[] = [];
  const definitions: AchievementDefinition[] = [];
  const ids = new Set<string>();
  content.forEach((entry: unknown, position) => {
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
    if (faults.length === 0) {
      definitions.push(definitionOf(entry));
    }
    issues.push(...faults.map((fault) => issue([label], fault)));
  });
  return issues.length === 0 ? valid(definitions) : invalid(issues);
}

export function catalogueFaultMessage(fault: Issue): string {
  return [CATALOGUE_NAME, ...fault.path].join(", ") + `: ${fault.message}`;
}
