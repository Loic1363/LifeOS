import type { AchievementHistory } from "./history.js";
import type { ParameterRules, Parameters } from "./parameters.js";
import type { BestSoFarSeries } from "./series.js";

export interface Unit {
  readonly singular: string;
  readonly plural: string;
  readonly decimals: number;
}

export interface FamilyRule {
  readonly parameters: ParameterRules;
  readonly unit: (parameters: Parameters) => Unit;
  readonly series: (
    history: AchievementHistory,
    parameters: Parameters,
  ) => BestSoFarSeries;
}

const ONE_DECIMAL = 1;

export function counted(singular: string, plural = `${singular}s`): Unit {
  return { singular, plural, decimals: 0 };
}

export function measuredIn(symbol: string, decimals = ONE_DECIMAL): Unit {
  return { singular: symbol, plural: symbol, decimals };
}

export const NO_PARAMETERS: ParameterRules = {};
