import {
  CHARACTER_STAGE_COUNT,
  type AchievementCategory,
  type AchievementTier,
  type CategoryBadges,
  type CharacterLevelUp,
  type CharacterNextStage,
  type CharacterResponse,
  type CharacterTrait,
  type CharacterTraitState,
  type PendingDayXp,
  type UnlockedBadge,
} from "@lifeos/contracts";
import { addDays, toLocalDate } from "../../data";
import {
  type AreaName,
  formatCapitalized,
  formatCountOf,
  formatDate,
  formatWholeNumber,
  formatXp,
  formatXpGain,
  formatXpOfLevel,
} from "../../style";
import {
  type CharacterTraits,
  STAGE_NUMBERS,
  type StageNumber,
} from "../../ui";

export const WIDE_CHARACTER_SCALE = 8;
export const SPLIT_CHARACTER_SCALE = 6;
export const NARROW_CHARACTER_SCALE = 5;
export const NEXT_STAGE_SCALE = 3;
export const BADGE_SCALE = 2;
export const LOCKED_CATEGORY_TIER: AchievementTier = "bronze";

export const TRAIT_AREAS: Readonly<Record<CharacterTrait, AreaName>> = {
  sleep: "sleep",
  weight: "body",
  activity: "activity",
  social: "social",
  gym: "gym",
  learning: "learning",
};

export const TRAIT_LABELS: Readonly<Record<CharacterTrait, string>> = {
  sleep: "Sleep",
  weight: "Weight",
  activity: "Activity",
  social: "Social",
  gym: "Gym",
  learning: "Learning",
};

export const CATEGORY_LABELS: Readonly<Record<AchievementCategory, string>> = {
  running: "Running",
  sleep: "Sleep",
  weight: "Weight",
  gym: "Gym",
  learning: "Learning",
  social: "Social",
  drinks: "Drinks",
  logging: "Logging",
};

export interface TraitRow {
  readonly trait: CharacterTrait;
  readonly area: AreaName;
  readonly label: string;
  readonly text: string;
  readonly next: string;
}

export interface LevelUpRow {
  readonly level: number;
  readonly title: string;
  readonly date: string;
}

export interface BadgeRow {
  readonly badge: UnlockedBadge;
  readonly detail: string;
}

export interface CategoryRow {
  readonly category: CategoryBadges;
  readonly label: string;
  readonly count: string;
  readonly badgeLabel: string;
}

export function stageNumberOf(stage: number): StageNumber {
  return STAGE_NUMBERS.find((known) => known === stage) ?? STAGE_NUMBERS[0];
}

export function stageLine(character: CharacterResponse): string {
  return `Stage ${String(character.stage.stage)} of ${String(CHARACTER_STAGE_COUNT)}, ${character.stage.name}`;
}

export function levelTitle(character: CharacterResponse): string {
  return `Level ${String(character.level)}`;
}

export function levelFraction(character: CharacterResponse): number {
  return character.xpIntoLevel / character.levelCostXp;
}

export function xpOfLevelLine(character: CharacterResponse): string {
  return formatXpOfLevel(character.xpIntoLevel, character.levelCostXp);
}

export function nextLevelLine(character: CharacterResponse): string {
  return `${formatXp(character.xpToNextLevel)} to level ${String(character.level + 1)}`;
}

function pendingDayName(day: PendingDayXp, today: string): string {
  if (day.date === today) {
    return "today";
  }
  return day.date === addDays(today, -1)
    ? "yesterday"
    : `on ${formatDate(toLocalDate(day.date))}`;
}

export function pendingLine(character: CharacterResponse): string | null {
  const days = [...character.pendingXp].reverse();
  return days.length === 0
    ? null
    : `Pending: ${days
        .map(
          (day) =>
            `${formatXpGain(day.xp)} ${pendingDayName(day, character.date)}`,
        )
        .join(", ")}`;
}

export function traitRow(state: CharacterTraitState): TraitRow {
  return {
    trait: state.trait,
    area: TRAIT_AREAS[state.trait],
    label: TRAIT_LABELS[state.trait],
    text:
      state.figure === null ? state.words : `${state.words}, ${state.figure}`,
    next: state.next ?? state.notice ?? "",
  };
}

export function characterTraits(
  states: readonly CharacterTraitState[],
): CharacterTraits {
  const stateOf = (trait: CharacterTrait): number =>
    states.find((state) => state.trait === trait)?.state ?? 0;
  const level = (trait: CharacterTrait): 0 | 1 | 2 => {
    const state = stateOf(trait);
    return state >= 2 ? 2 : state === 1 ? 1 : 0;
  };
  return {
    sleep: level("sleep"),
    weight: level("weight"),
    activity: level("activity"),
    social: level("social"),
    gym: level("gym"),
    learning: stateOf("learning") >= 1 ? 1 : 0,
  };
}

export function characterLabel(character: CharacterResponse): string {
  return `Your character at stage ${String(character.stage.stage)}, ${character.stage.name}`;
}

export function nextStageTitle(next: CharacterNextStage): string {
  return formatCapitalized(next.name);
}

export function nextStageDetail(next: CharacterNextStage): string {
  return `at level ${String(next.level)}, ${formatXp(next.xpAway)} from here`;
}

export function levelUpRow(levelUp: CharacterLevelUp): LevelUpRow {
  const level = `Level ${String(levelUp.level)}`;
  return {
    level: levelUp.level,
    title:
      levelUp.newStage === null
        ? level
        : `${level}, and stage ${String(levelUp.newStage)}`,
    date: formatDate(toLocalDate(levelUp.date)),
  };
}

export function badgeRow(badge: UnlockedBadge): BadgeRow {
  return {
    badge,
    detail: `${formatCapitalized(badge.tier)}, ${formatDate(toLocalDate(badge.date))}`,
  };
}

export function badgesLine(character: CharacterResponse): string {
  return `${formatCountOf(character.badges.unlocked, character.badges.total)} unlocked`;
}

export function categoryRow(category: CategoryBadges): CategoryRow {
  const label = CATEGORY_LABELS[category.category];
  return {
    category,
    label,
    count: formatCountOf(category.unlocked, category.total),
    badgeLabel:
      category.highestTier === null
        ? `${label}, no badge yet`
        : `${label}, ${category.highestTier} at best`,
  };
}

export function totalXpLine(character: CharacterResponse): string {
  return `${formatWholeNumber(character.totalXp)} XP in total`;
}
