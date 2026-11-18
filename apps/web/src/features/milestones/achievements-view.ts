import {
  ACHIEVEMENT_CATEGORIES,
  type Achievement,
  type AchievementCategory,
  type AchievementTier,
  type AchievementTierState,
  type AchievementsResponse,
} from "@lifeos/contracts";
import { toLocalDate } from "../../data";
import {
  formatCapitalized,
  formatCoins,
  formatCoinsGain,
  formatCountOf,
  formatDayMonthYear,
} from "../../style";
import { CATEGORY_LABELS } from "./character-view";

export const ALL_CATEGORIES = "all";
export const ACHIEVEMENT_STATUSES = [
  "all",
  "unlocked",
  "in-progress",
  "locked",
] as const;
export const ACHIEVEMENT_SORTS = ["recent", "category", "closest"] as const;

export type CategoryFilter = AchievementCategory | typeof ALL_CATEGORIES;
export type AchievementStatus = (typeof ACHIEVEMENT_STATUSES)[number];
export type AchievementSort = (typeof ACHIEVEMENT_SORTS)[number];

export interface AchievementFilters {
  readonly category: CategoryFilter;
  readonly status: AchievementStatus;
  readonly sort: AchievementSort;
}

export const DEFAULT_FILTERS: AchievementFilters = {
  category: ALL_CATEGORIES,
  status: "all",
  sort: "recent",
};

export const ROW_BADGE_SCALE = 2;
export const DETAIL_BADGE_SCALE = 4;
export const LOCKED_TEXT = "Locked";
export const NO_MATCH_TEXT = "No achievement matches these filters";

export const STATUS_LABELS: Readonly<Record<AchievementStatus, string>> = {
  all: "All",
  unlocked: "Unlocked",
  "in-progress": "In progress",
  locked: "Locked",
};

export const SORT_LABELS: Readonly<Record<AchievementSort, string>> = {
  recent: "Recent",
  category: "Category",
  closest: "Closest to next tier",
};

export interface TierLine {
  readonly tier: AchievementTier;
  readonly label: string;
  readonly date: string | null;
}

export interface AchievementRow {
  readonly achievement: Achievement;
  readonly badgeTier: AchievementTier;
  readonly locked: boolean;
  readonly badgeLabel: string;
  readonly tiers: readonly TierLine[];
  readonly fraction: number | null;
}

export interface TierDetail {
  readonly state: AchievementTierState;
  readonly label: string;
  readonly date: string;
  readonly coins: string;
  readonly locked: boolean;
}

export function isCategoryFilter(
  value: string | null,
): value is CategoryFilter {
  return (
    value === ALL_CATEGORIES ||
    ACHIEVEMENT_CATEGORIES.some((category) => category === value)
  );
}

export function isAchievementStatus(
  value: string | null,
): value is AchievementStatus {
  return ACHIEVEMENT_STATUSES.some((status) => status === value);
}

export function isAchievementSort(
  value: string | null,
): value is AchievementSort {
  return ACHIEVEMENT_SORTS.some((sort) => sort === value);
}

function unlockedTiers(
  achievement: Achievement,
): readonly AchievementTierState[] {
  return achievement.tiers.filter((tier) => tier.unlockedOn !== null);
}

export function highestTier(
  achievement: Achievement,
): AchievementTierState | null {
  return unlockedTiers(achievement).at(-1) ?? null;
}

export function nextTier(
  achievement: Achievement,
): AchievementTierState | null {
  return achievement.tiers.find((tier) => tier.unlockedOn === null) ?? null;
}

export function isUnlocked(achievement: Achievement): boolean {
  return highestTier(achievement) !== null;
}

export function isInProgress(achievement: Achievement): boolean {
  return nextTier(achievement) !== null && achievement.progress.value > 0;
}

export function hasStatus(
  achievement: Achievement,
  status: AchievementStatus,
): boolean {
  switch (status) {
    case "all":
      return true;
    case "unlocked":
      return isUnlocked(achievement);
    case "in-progress":
      return isInProgress(achievement);
    case "locked":
      return !isUnlocked(achievement);
  }
}

export function latestUnlock(achievement: Achievement): string | null {
  return unlockedTiers(achievement)
    .flatMap((tier) => (tier.unlockedOn === null ? [] : [tier.unlockedOn]))
    .reduce<string | null>(
      (latest, date) => (latest === null || date > latest ? date : latest),
      null,
    );
}

export function closeness(achievement: Achievement): number | null {
  const { value, target } = achievement.progress;
  return target === null ? null : Math.min(1, Math.max(0, value / target));
}

function byRecentUnlock(left: Achievement, right: Achievement): number {
  const leftDate = latestUnlock(left);
  const rightDate = latestUnlock(right);
  if (leftDate === rightDate) {
    return 0;
  }
  if (leftDate === null || rightDate === null) {
    return leftDate === null ? 1 : -1;
  }
  return leftDate < rightDate ? 1 : -1;
}

function byCategory(left: Achievement, right: Achievement): number {
  return (
    ACHIEVEMENT_CATEGORIES.indexOf(left.category) -
    ACHIEVEMENT_CATEGORIES.indexOf(right.category)
  );
}

function byCloseness(left: Achievement, right: Achievement): number {
  return (closeness(right) ?? -1) - (closeness(left) ?? -1);
}

const SORT_ORDERS: Readonly<
  Record<AchievementSort, (left: Achievement, right: Achievement) => number>
> = {
  recent: byRecentUnlock,
  category: byCategory,
  closest: byCloseness,
};

export function visibleAchievements(
  achievements: readonly Achievement[],
  filters: AchievementFilters,
): readonly Achievement[] {
  return achievements
    .filter(
      (achievement) =>
        (filters.category === ALL_CATEGORIES ||
          achievement.category === filters.category) &&
        hasStatus(achievement, filters.status),
    )
    .map((achievement, index) => ({ achievement, index }))
    .sort(
      (left, right) =>
        SORT_ORDERS[filters.sort](left.achievement, right.achievement) ||
        left.index - right.index,
    )
    .map(({ achievement }) => achievement);
}

export function tierDate(unlockedOn: string | null): string | null {
  return unlockedOn === null
    ? null
    : formatDayMonthYear(toLocalDate(unlockedOn));
}

export function tierLine(tier: AchievementTierState): TierLine {
  return {
    tier: tier.tier,
    label: formatCapitalized(tier.tier),
    date: tierDate(tier.unlockedOn),
  };
}

export function tierLineText(line: TierLine): string {
  return line.date === null ? line.label : `${line.label} · ${line.date}`;
}

export function achievementRow(achievement: Achievement): AchievementRow {
  const highest = highestTier(achievement);
  const shown = highest ?? achievement.tiers[0];
  const badgeTier = shown?.tier ?? "bronze";
  return {
    achievement,
    badgeTier,
    locked: highest === null,
    badgeLabel:
      highest === null
        ? `${achievement.name}, locked`
        : `${highest.title}, ${highest.tier}`,
    tiers: achievement.tiers.map(tierLine),
    fraction: closeness(achievement),
  };
}

export function tierDetail(tier: AchievementTierState): TierDetail {
  return {
    state: tier,
    label: formatCapitalized(tier.tier),
    date: tierDate(tier.unlockedOn) ?? LOCKED_TEXT,
    coins: `${formatCoinsGain(tier.coins)} ${tier.coins === 1 ? "coin" : "coins"}`,
    locked: tier.unlockedOn === null,
  };
}

export function badgesHeadline(response: AchievementsResponse): string {
  return formatCountOf(response.badges.unlocked, response.badges.total);
}

export function coinsHeadline(response: AchievementsResponse): string {
  return `${formatCoins(response.coins.fromAchievements)} from achievements`;
}

export function categoryOptions(
  achievements: readonly Achievement[],
): readonly { value: CategoryFilter; label: string; count: number }[] {
  return [
    { value: ALL_CATEGORIES, label: "All", count: achievements.length },
    ...ACHIEVEMENT_CATEGORIES.map((category) => ({
      value: category,
      label: CATEGORY_LABELS[category],
      count: achievements.filter(
        (achievement) => achievement.category === category,
      ).length,
    })),
  ];
}

export const STATUS_OPTIONS = ACHIEVEMENT_STATUSES.map((status) => ({
  value: status,
  label: STATUS_LABELS[status],
}));

export const SORT_OPTIONS = ACHIEVEMENT_SORTS.map((sort) => ({
  value: sort,
  label: SORT_LABELS[sort],
}));
