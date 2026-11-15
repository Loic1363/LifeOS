import {
  type NumberBounds,
  validateBoundedNumber,
} from "../validation/bounded-number.js";
import {
  IssueCollector,
  type Validated,
  invalidField,
  valid,
} from "../validation/issue.js";
import { type DrinkType, drinkDefinition } from "./drink-catalog.js";

export const SERVING_QUANTITY_MIN = 1;
export const SERVING_QUANTITY_MAX = 50;
export const SERVINGS_PER_DAY_MAX = 100;
export const ABV_PERCENT_MIN = 0.5;
export const ABV_PERCENT_MAX = 70;
export const ABV_PERCENT_DECIMALS = 1;

export const SERVING_QUANTITY_BOUNDS: NumberBounds = {
  name: "quantity",
  minimum: SERVING_QUANTITY_MIN,
  maximum: SERVING_QUANTITY_MAX,
  decimals: 0,
};

export const ABV_PERCENT_BOUNDS: NumberBounds = {
  name: "abvPercent",
  minimum: ABV_PERCENT_MIN,
  maximum: ABV_PERCENT_MAX,
  decimals: ABV_PERCENT_DECIMALS,
};

export interface DrinkServing {
  readonly type: DrinkType;
  readonly sizeMl: number | null;
  readonly quantity: number;
  readonly abvPercent: number | null;
}

export interface DrinkServingDraft {
  readonly type: DrinkType;
  readonly sizeMl: number | null;
  readonly quantity: number;
  readonly abvPercent: number | null;
}

function validateSizeMl(
  draft: DrinkServingDraft,
  path: readonly string[],
): Validated<number | null> {
  const definition = drinkDefinition(draft.type);
  const sizePath = [...path, "sizeMl"];
  if (definition.measure === "cups") {
    return draft.sizeMl === null
      ? valid(null)
      : invalidField(
          sizePath,
          `${draft.type} is counted in cups and takes no size`,
        );
  }
  const sizeMl = draft.sizeMl ?? definition.defaultSizeMl;
  if (sizeMl === null || !definition.sizesMl.includes(sizeMl)) {
    return invalidField(
      sizePath,
      `${draft.type} allows the sizes ${definition.sizesMl.join(", ")} ml`,
    );
  }
  return valid(sizeMl);
}

function validateAbvPercent(
  draft: DrinkServingDraft,
  path: readonly string[],
): Validated<number | null> {
  const definition = drinkDefinition(draft.type);
  const abvPath = [...path, "abvPercent"];
  if (!definition.alcoholic) {
    return draft.abvPercent === null
      ? valid(null)
      : invalidField(
          abvPath,
          `${draft.type} is not alcoholic and takes no ABV`,
        );
  }
  const abvPercent = draft.abvPercent ?? definition.defaultAbvPercent;
  if (abvPercent === null) {
    return invalidField(abvPath, `${draft.type} must carry an ABV`);
  }
  return validateBoundedNumber(abvPercent, ABV_PERCENT_BOUNDS, abvPath);
}

export function createDrinkServing(
  draft: DrinkServingDraft,
  path: readonly string[] = [],
): Validated<DrinkServing> {
  const collector = new IssueCollector();
  const sizeMl = collector.take(validateSizeMl(draft, path), null);
  const abvPercent = collector.take(validateAbvPercent(draft, path), null);
  const quantity = collector.take(
    validateBoundedNumber(draft.quantity, SERVING_QUANTITY_BOUNDS, [
      ...path,
      "quantity",
    ]),
    SERVING_QUANTITY_MIN,
  );
  return collector.result(() => ({
    type: draft.type,
    sizeMl,
    quantity,
    abvPercent,
  }));
}

export function createDrinkServings(
  drafts: readonly DrinkServingDraft[],
  path: readonly string[] = [],
): Validated<readonly DrinkServing[]> {
  if (drafts.length > SERVINGS_PER_DAY_MAX) {
    return invalidField(
      path,
      `a day holds at most ${String(SERVINGS_PER_DAY_MAX)} servings`,
    );
  }
  const collector = new IssueCollector();
  const servings: DrinkServing[] = [];
  drafts.forEach((draft, index) => {
    const serving = createDrinkServing(draft, [...path, String(index)]);
    if (serving.ok) {
      servings.push(serving.value);
    } else {
      collector.addAll(serving.issues);
    }
  });
  return collector.result(() => servings);
}
