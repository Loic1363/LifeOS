import {
  type InsightUnit,
  formatInsightValue,
} from "../insights/insight-values.js";
import type { Language } from "../language/language.js";
import { type Noun, toolsOf } from "../language/language-tools.js";
import { roundTo } from "../numbers/rounding.js";

const AVERAGE_DECIMALS = 1;

export interface AmountTexts {
  readonly shortNumber: (value: number) => string;
  readonly counted: (value: number, noun: Noun) => string;
  readonly formatted: (unit: InsightUnit) => (value: number) => string;
  readonly kilograms: (value: number) => string;
}

export function amountTextsIn(language: Language): AmountTexts {
  const { count, figure, unitSpace } = toolsOf(language);
  const shown = (value: number): number => roundTo(value, AVERAGE_DECIMALS);
  return {
    shortNumber: (value) => figure(shown(value)),
    counted: (value, noun) => count(shown(value), noun),
    formatted: (unit) => (value) => formatInsightValue(value, unit, language),
    kilograms: (value) => `${figure(shown(value))}${unitSpace}kg`,
  };
}
