import { roundTo } from "../../domain/numbers/rounding.js";

export const WEIGHT_DECIMALS = 3;
export const QUANTITY_DECIMALS = 6;

export function weightValue(kilograms: number): number {
  return roundTo(kilograms, WEIGHT_DECIMALS);
}

export function quantityValue(quantity: number): number {
  return roundTo(quantity, QUANTITY_DECIMALS);
}

export function optionalWeightValue(kilograms: number | null): number | null {
  return kilograms === null ? null : weightValue(kilograms);
}

export function optionalQuantityValue(quantity: number | null): number | null {
  return quantity === null ? null : quantityValue(quantity);
}
