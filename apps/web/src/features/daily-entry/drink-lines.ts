import {
  DRINK_TYPES,
  SERVING_QUANTITY_MAX,
  type DrinkServing,
  type DrinkServingInput,
  type DrinkType,
} from "@lifeos/contracts";
import { drinkKind } from "./drink-catalog";

export interface DrinkLine {
  readonly type: DrinkType;
  readonly sizeMl: number | null;
  readonly abvPercent: number | null;
  readonly quantity: number;
}

export type DrinkLineKey = string;

export type DrinkLineIdentity = Omit<DrinkLine, "quantity">;

export function lineKey(line: DrinkLineIdentity): DrinkLineKey {
  return `${line.type}|${String(line.sizeMl)}|${String(line.abvPercent)}`;
}

function sameLine(line: DrinkLineIdentity, other: DrinkLineIdentity): boolean {
  return lineKey(line) === lineKey(other);
}

function sizeRank(line: DrinkLineIdentity): number {
  return line.sizeMl === null
    ? 0
    : drinkKind(line.type).sizesMl.indexOf(line.sizeMl);
}

function inCatalogOrder(left: DrinkLine, right: DrinkLine): number {
  return (
    DRINK_TYPES.indexOf(left.type) - DRINK_TYPES.indexOf(right.type) ||
    sizeRank(left) - sizeRank(right) ||
    (left.abvPercent ?? 0) - (right.abvPercent ?? 0)
  );
}

function withQuantity(
  lines: readonly DrinkLine[],
  identity: DrinkLineIdentity,
  change: (quantity: number) => number,
): readonly DrinkLine[] {
  const current = quantityOf(lines, identity);
  const next = Math.max(0, change(current));
  const others = lines.filter((line) => !sameLine(line, identity));
  return next === 0
    ? others
    : [...others, { ...identity, quantity: next }].sort(inCatalogOrder);
}

export function groupServings(
  servings: readonly DrinkServing[],
): readonly DrinkLine[] {
  return servings.reduce<readonly DrinkLine[]>(
    (lines, serving) =>
      withQuantity(
        lines,
        {
          type: serving.type,
          sizeMl: serving.sizeMl,
          abvPercent: serving.abvPercent,
        },
        (quantity) => quantity + serving.quantity,
      ),
    [],
  );
}

export function quantityOf(
  lines: readonly DrinkLine[],
  identity: DrinkLineIdentity,
): number {
  return lines.find((line) => sameLine(line, identity))?.quantity ?? 0;
}

export function canAddServing(
  lines: readonly DrinkLine[],
  identity: DrinkLineIdentity,
): boolean {
  return quantityOf(lines, identity) < SERVING_QUANTITY_MAX;
}

export function addServing(
  lines: readonly DrinkLine[],
  identity: DrinkLineIdentity,
): readonly DrinkLine[] {
  return canAddServing(lines, identity)
    ? withQuantity(lines, identity, (quantity) => quantity + 1)
    : lines;
}

export function removeServing(
  lines: readonly DrinkLine[],
  identity: DrinkLineIdentity,
): readonly DrinkLine[] {
  return withQuantity(lines, identity, (quantity) => quantity - 1);
}

export function usualSize(
  lines: readonly DrinkLine[],
  type: DrinkType,
  abvPercent: number | null,
  fallbackSizeMl: number | null,
): number | null {
  const candidates = lines.filter(
    (line) => line.type === type && line.abvPercent === abvPercent,
  );
  const most = candidates.reduce<DrinkLine | null>(
    (best, line) =>
      best === null || line.quantity > best.quantity ? line : best,
    null,
  );
  return most?.sizeMl ?? fallbackSizeMl;
}

export function linesOfType(
  lines: readonly DrinkLine[],
  type: DrinkType,
): readonly DrinkLine[] {
  return lines.filter((line) => line.type === type);
}

export interface SentServings {
  readonly servings: readonly DrinkServingInput[];
  readonly lineKeys: readonly DrinkLineKey[];
}

function quantitiesWithinLimit(quantity: number): number[] {
  const quantities: number[] = [];
  for (let left = quantity; left > 0; left -= SERVING_QUANTITY_MAX) {
    quantities.push(Math.min(left, SERVING_QUANTITY_MAX));
  }
  return quantities;
}

function toServingInput(line: DrinkLine, quantity: number): DrinkServingInput {
  return {
    type: line.type,
    sizeMl: line.sizeMl,
    abvPercent: line.abvPercent,
    quantity,
  } as DrinkServingInput;
}

export function toSentServings(lines: readonly DrinkLine[]): SentServings {
  const sent = [...lines].sort(inCatalogOrder).flatMap((line) =>
    quantitiesWithinLimit(line.quantity).map((quantity) => ({
      serving: toServingInput(line, quantity),
      key: lineKey(line),
    })),
  );
  return {
    servings: sent.map(({ serving }) => serving),
    lineKeys: sent.map(({ key }) => key),
  };
}
