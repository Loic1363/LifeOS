import type {
  CalendarDateText,
  WeeklyTarget,
  WeeklyTargetKey,
  WeeklyTargetsResponse,
} from "@lifeos/contracts";
import { toLocalDate } from "../../../data";
import type { AreaName, Wording } from "../../../style";
import { NO_VALUE } from "../day-kpis";
import { atlasHeroSpanAt, type AtlasHeroLimits } from "./atlas-frame";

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

const TARGET_AREAS: Readonly<Record<WeeklyTargetKey, AreaName>> = {
  gym: "gym",
  englishEpisodes: "learning",
  reading: "learning",
  alcoholFreeDays: "drinks",
  running: "activity",
};

const LOADING_KEYS: readonly WeeklyTargetKey[] = [
  "gym",
  "englishEpisodes",
  "reading",
  "alcoholFreeDays",
];

const PERCENT = 100;
const TENTHS = 10;

function amountText(
  key: WeeklyTargetKey,
  amount: number,
  wording: Wording,
): string {
  const { formatWholeNumber, kilometresParts } = wording.formats;
  return key === "running"
    ? kilometresParts(amount).value
    : formatWholeNumber(amount);
}

function withUnit(
  key: WeeklyTargetKey,
  amount: number,
  wording: Wording,
): string {
  const {
    formatDays,
    formatEpisodeCount,
    formatKilometres,
    formatPageCount,
    formatSessionCount,
  } = wording.formats;
  switch (key) {
    case "gym":
      return formatSessionCount(amount);
    case "englishEpisodes":
      return formatEpisodeCount(amount);
    case "reading":
      return formatPageCount(amount);
    case "alcoholFreeDays":
      return formatDays(amount);
    case "running":
      return formatKilometres(amount);
  }
}

export function shareOf(amount: number, target: number): number {
  return target <= 0 ? 1 : Math.min(1, amount / target);
}

export function percentOf(
  amount: number,
  target: number,
  wording: Wording,
): string {
  const { formatShare } = wording.formats;
  return formatShare(Math.round(shareOf(amount, target) * PERCENT));
}

export function leftText(
  key: WeeklyTargetKey,
  amount: number,
  target: number,
  wording: Wording,
): string {
  const { formatToGo } = wording.formats;
  const words = wording.messages.today.targets;
  if (amount >= target) {
    return words.reached;
  }
  const left =
    key === "running"
      ? Math.round((target - amount) * TENTHS) / TENTHS
      : target - amount;
  return formatToGo(withUnit(key, left, wording));
}

export function drinksText(
  count: number,
  limit: number,
  wording: Wording,
): string {
  const { formatWholeNumber } = wording.formats;
  const words = wording.messages.today.targets;
  return words.drinksOfMax(formatWholeNumber(count), limit);
}

function targetView(
  target: WeeklyTarget,
  drinks: WeeklyTargetsResponse["drinks"],
  wording: Wording,
): TargetView {
  const words = wording.messages.today.targets;
  const { key, amount } = target;
  const alcohol = key === "alcoholFreeDays";
  return {
    key,
    area: TARGET_AREAS[key],
    name: words.names[key],
    fraction: shareOf(amount, target.target),
    percent: percentOf(amount, target.target, wording),
    value: amountText(key, amount, wording),
    valueRest: `/ ${withUnit(key, target.target, wording)}`,
    detail: alcohol
      ? drinksText(drinks.count, drinks.limit, wording)
      : leftText(key, amount, target.target, wording),
    detailTone: alcohol && drinks.count > drinks.limit ? "negative" : "default",
  };
}

function loadingView(key: WeeklyTargetKey, wording: Wording): TargetView {
  const words = wording.messages.today.targets;
  return {
    key,
    area: TARGET_AREAS[key],
    name: words.names[key],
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
  wording: Wording,
): string {
  const { formatDate } = wording.formats;
  const list = wording.messages.today.list;
  const day = formatDate(toLocalDate(to));
  return today !== undefined && to < today
    ? list.endedOn(day)
    : list.endsOn(day);
}

export function weeklyTargetsView(
  targets: WeeklyTargetsResponse | undefined,
  today: CalendarDateText | undefined,
  wording: Wording,
): WeeklyTargetsView {
  if (targets === undefined) {
    return {
      end: null,
      targets: LOADING_KEYS.map((key) => loadingView(key, wording)),
    };
  }
  return {
    end: weekEndText(targets.to, today, wording),
    targets: targets.targets.map((target) =>
      targetView(target, targets.drinks, wording),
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
