import type { DayInput, DayResponse, DrinkTimes } from "@lifeos/contracts";
import {
  groupServings,
  toSentServings,
  type DrinkLine,
  type DrinkLineKey,
} from "./drink-lines";
import {
  outingDraftsOf,
  toSentOutings,
  type OutingDraft,
} from "./outing-draft";
import type { Wording } from "../../style";

export interface DayDraft {
  readonly weight: string;
  readonly drinks: readonly DrinkLine[];
  readonly drinkTimes: DrinkTimes;
  readonly outings: readonly OutingDraft[];
  readonly mood: number | null;
  readonly energy: number | null;
  readonly memo: string;
  readonly weightEstimated?: boolean;
}

export function withTypedWeight(draft: DayDraft, weight: string): DayDraft {
  return {
    weight,
    drinks: draft.drinks,
    drinkTimes: draft.drinkTimes,
    outings: draft.outings,
    mood: draft.mood,
    energy: draft.energy,
    memo: draft.memo,
  };
}

export interface SentDay {
  readonly input: DayInput;
  readonly lineKeys: readonly DrinkLineKey[];
  readonly outingKeys: readonly number[];
}

const WEIGHT_PATTERN = /^\d{0,3}([.,]\d{0,2})?$/;
const ABV_PATTERN = /^\d{0,2}([.,]\d?)?$/;

export function isWeightText(text: string): boolean {
  return WEIGHT_PATTERN.test(text);
}

export function isAbvText(text: string): boolean {
  return ABV_PATTERN.test(text);
}

export function parseDecimal(text: string): number | null {
  const value = Number(text.replace(",", "."));
  return text.trim() === "" || Number.isNaN(value) ? null : value;
}

export function draftOf(day: DayResponse, { formats }: Wording): DayDraft {
  return {
    weight:
      day.weightKg === null ? "" : formats.formatFieldNumber(day.weightKg),
    drinks: groupServings(day.drinks),
    drinkTimes: day.drinkTimes,
    outings: outingDraftsOf(day.outings),
    mood: day.mood,
    energy: day.energy,
    memo: day.memo ?? "",
    ...(day.weightEstimated ? { weightEstimated: true } : {}),
  };
}

export function toSentDay(draft: DayDraft): SentDay {
  const { servings, lineKeys } = toSentServings(draft.drinks);
  const { outings, outingKeys } = toSentOutings(draft.outings);
  return {
    input: {
      weightKg: parseDecimal(draft.weight),
      drinks: [...servings],
      drinkTimes: draft.drinkTimes,
      outings: [...outings],
      mood: draft.mood,
      energy: draft.energy,
      memo: draft.memo === "" ? null : draft.memo,
      ...(draft.weightEstimated === true ? { weightEstimated: true } : {}),
    },
    lineKeys,
    outingKeys,
  };
}
