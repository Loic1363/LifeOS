import type {
  CalendarDateText,
  WeeklyTarget,
  WeeklyTargetKey,
  WeeklyTargetsResponse,
} from "@lifeos/contracts";
import { toLocalDate } from "../../../data";
import {
  formatDate,
  formatWholeNumber,
  kilometresParts,
  type AreaName,
} from "../../../style";
import { NO_VALUE } from "../day-kpis";
import { atlasHeroSpanAt, type AtlasHeroLimits } from "./atlas-frame";

export const WEEKLY_TARGETS_TITLE = "Weekly targets";
export const EDIT_GOALS = "Edit goals";
export const REACHED = "Reached";

export type TargetTone = "default" | "negative";

export interface TargetView {
  readonly key: WeeklyTargetKey;
  readonly area: AreaName;
  readonly name: string;
  readonly fraction: number | null;
  readonly percent: string;
  readonly value: string;
  readonly valueRest: string;
  readonly detail: string;
  readonly detailTone: TargetTone;
}

export interface WeeklyTargetsView {
  readonly end: string | null;
  readonly targets: readonly TargetView[];
}

interface Unit {
  readonly one: string;
  readonly several: string;
}

interface TargetKind {
  readonly area: AreaName;
  readonly name: string;
  readonly unit: Unit;
}

const TARGET_KINDS: Readonly<Record<WeeklyTargetKey, TargetKind>> = {
  gym: {
    area: "gym",
    name: "Gym",
    unit: { one: "session", several: "sessions" },
  },
  englishEpisodes: {
    area: "learning",
    name: "English episodes",
    unit: { one: "episode", several: "episodes" },
  },
  reading: {
    area: "learning",
    name: "Reading",
    unit: { one: "page", several: "pages" },
  },
  alcoholFreeDays: {
    area: "drinks",
    name: "Alcohol-free days",
    unit: { one: "day", several: "days" },
  },
  running: {
    area: "activity",
    name: "Running",
    unit: { one: "km", several: "km" },
  },
};

const LOADING_KEYS: readonly WeeklyTargetKey[] = [
  "gym",
  "englishEpisodes",
  "reading",
  "alcoholFreeDays",
];

const PERCENT = 100;
const TENTHS = 10;

function amountText(key: WeeklyTargetKey, amount: number): string {
  return key === "running"
    ? kilometresParts(amount).value
    : formatWholeNumber(amount);
}

function withUnit(key: WeeklyTargetKey, amount: number): string {
  const { unit } = TARGET_KINDS[key];
  return `${amountText(key, amount)} ${amount === 1 ? unit.one : unit.several}`;
}

export function shareOf(amount: number, target: number): number {
  return target <= 0 ? 1 : Math.min(1, amount / target);
}

export function percentOf(amount: number, target: number): string {
  return `${String(Math.round(shareOf(amount, target) * PERCENT))}%`;
}

export function leftText(
  key: WeeklyTargetKey,
  amount: number,
  target: number,
): string {
  if (amount >= target) {
    return REACHED;
  }
  const left =
    key === "running"
      ? Math.round((target - amount) * TENTHS) / TENTHS
      : target - amount;
  return `${withUnit(key, left)} to go`;
}

export function drinksText(count: number, limit: number): string {
  return `${formatWholeNumber(count)} of ${formatWholeNumber(limit)} ${limit === 1 ? "drink" : "drinks"} max`;
}

function targetView(
  target: WeeklyTarget,
  drinks: WeeklyTargetsResponse["drinks"],
): TargetView {
  const { key, amount } = target;
  const kind = TARGET_KINDS[key];
  const alcohol = key === "alcoholFreeDays";
  return {
    key,
    area: kind.area,
    name: kind.name,
    fraction: shareOf(amount, target.target),
    percent: percentOf(amount, target.target),
    value: amountText(key, amount),
    valueRest: `/ ${withUnit(key, target.target)}`,
    detail: alcohol
      ? drinksText(drinks.count, drinks.limit)
      : leftText(key, amount, target.target),
    detailTone: alcohol && drinks.count > drinks.limit ? "negative" : "default",
  };
}

function loadingView(key: WeeklyTargetKey): TargetView {
  const kind = TARGET_KINDS[key];
  return {
    key,
    area: kind.area,
    name: kind.name,
    fraction: null,
    percent: NO_VALUE,
    value: NO_VALUE,
    valueRest: "",
    detail: NO_VALUE,
    detailTone: "default",
  };
}

export function weekEndText(
  to: CalendarDateText,
  today: CalendarDateText | undefined,
): string {
  const day = formatDate(toLocalDate(to));
  return today !== undefined && to < today ? `ended ${day}` : `ends ${day}`;
}

export function weeklyTargetsView(
  targets: WeeklyTargetsResponse | undefined,
  today: CalendarDateText | undefined,
): WeeklyTargetsView {
  if (targets === undefined) {
    return { end: null, targets: LOADING_KEYS.map(loadingView) };
  }
  return {
    end: weekEndText(targets.to, today),
    targets: targets.targets.map((target) =>
      targetView(target, targets.drinks),
    ),
  };
}

export interface TargetColumnLimits extends AtlasHeroLimits {
  readonly atlasTargetShare: number;
}

export function targetColumns(
  width: number,
  count: number,
  limits: TargetColumnLimits,
): number {
  const span = atlasHeroSpanAt(width, limits);
  const keepsShare = (columns: number): boolean =>
    width / columns >= limits.atlasTargetShare;
  const oneRow = Math.max(1, count);
  if (span === "wide" && keepsShare(oneRow)) {
    return oneRow;
  }
  const folded = span === "narrow" || count === 4 ? 2 : 3;
  if (keepsShare(folded)) {
    return folded;
  }
  return Math.max(1, Math.floor(width / limits.atlasTargetShare));
}
