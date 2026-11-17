import { roundTo } from "../../numbers/rounding.js";
import {
  BEST_STATE,
  TRAIT_BEST_STATE,
  type TraitKey,
  type TraitReading,
  WORST_STATE,
} from "./trait.js";
import { WEIGHT_MIDDLE_FROM_SHARE } from "./weight-trait.js";

export interface TraitSentence {
  readonly state: string;
  readonly figure: string | null;
  readonly next: string | null;
  readonly notice: string | null;
}

export const NO_DATA_NOTICE = "No data";
export const NO_TARGET_NOTICE = "No target";

const STATE_WORDS: Readonly<Record<TraitKey, readonly string[]>> = {
  sleep: ["heavy shadows", "light shadows", "rested eyes"],
  weight: ["heavier silhouette", "middle silhouette", "lean silhouette"],
  activity: ["slow walk", "normal walk", "brisk walk"],
  social: ["hunched", "neutral posture", "upright and open"],
  gym: ["soft arms", "arms taking shape", "defined arms"],
  learning: ["no glasses", "glasses on"],
};

const MINUTES_PER_HOUR = 60;
const RATE_DECIMALS = 2;
const AMOUNT_DECIMALS = 1;

export function traitStateWords(trait: TraitKey, state: number): string {
  return STATE_WORDS[trait][state] ?? "";
}

export function hoursText(hours: number): string {
  const minutes = Math.round(hours * MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  const whole = String(Math.floor(minutes / MINUTES_PER_HOUR));
  return rest === 0
    ? `${whole} h`
    : `${whole} h ${String(rest).padStart(2, "0")}`;
}

function amount(value: number, decimals: number): string {
  return String(roundTo(value, decimals));
}

function counted(value: number, singular: string): string {
  const text = amount(value, RATE_DECIMALS);
  return `${text} ${text === "1" ? singular : `${singular}s`}`;
}

function figureOf(trait: TraitKey, value: number, lower: number): string {
  switch (trait) {
    case "sleep":
      return `${hoursText(value)} average`;
    case "weight":
      return `${amount(Math.max(0, value), AMOUNT_DECIMALS)} of ${amount(lower / WEIGHT_MIDDLE_FROM_SHARE, AMOUNT_DECIMALS)} kg lost`;
    case "activity":
      return `${amount(value, AMOUNT_DECIMALS)} km a week`;
    case "social":
      return `${counted(value, "outing")} a week`;
    case "gym":
      return `${counted(value, "session")} a week`;
    case "learning":
      return `${counted(value, "learning day")} a week`;
  }
}

function thresholdText(trait: TraitKey, threshold: number): string {
  switch (trait) {
    case "sleep":
      return hoursText(threshold);
    case "weight":
      return `${amount(threshold, AMOUNT_DECIMALS)} kg lost`;
    case "activity":
      return `${amount(threshold, AMOUNT_DECIMALS)} km`;
    case "social":
    case "gym":
      return `${amount(threshold, RATE_DECIMALS)} a week`;
    case "learning":
      return `${amount(threshold, RATE_DECIMALS)} days a week`;
  }
}

const NEXT_WORDS: Readonly<Record<TraitKey, readonly string[]>> = {
  sleep: ["lighter from", "gone from", "holds above"],
  weight: ["middle from", "leaner from", "holds above"],
  activity: ["normal from", "brisk from", "holds above"],
  social: ["neutral from", "upright from", "holds above"],
  gym: ["taking shape from", "defined from", "holds above"],
  learning: ["on from", "stays on from"],
};

function nextOf(
  trait: TraitKey,
  state: number,
  lower: number,
  upper: number,
): string {
  const best = TRAIT_BEST_STATE[trait];
  const threshold =
    state === WORST_STATE && best === BEST_STATE ? lower : upper;
  return `${NEXT_WORDS[trait][state] ?? ""} ${thresholdText(trait, threshold)}`;
}

export function traitSentence(
  trait: TraitKey,
  state: number,
  reading: TraitReading,
): TraitSentence {
  const words = traitStateWords(trait, state);
  const { value, lower, upper } = reading;
  if (
    reading.kind !== "measured" ||
    value === null ||
    lower === null ||
    upper === null
  ) {
    return {
      state: words,
      figure: null,
      next: null,
      notice: reading.kind === "no_target" ? NO_TARGET_NOTICE : NO_DATA_NOTICE,
    };
  }
  return {
    state: words,
    figure: figureOf(trait, value, lower),
    next: nextOf(trait, state, lower, upper),
    notice: null,
  };
}
