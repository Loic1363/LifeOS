import type { CalendarDate } from "../../calendar/calendar-date.js";
import type {
  AchievementCategory,
  AchievementDefinition,
  AchievementFamily,
} from "../achievements/achievement.js";
import type { AchievementTier } from "../experience.js";
import type { DrawnMission, MissionPeriod } from "../missions/mission.js";
import { periodOfKey } from "../missions/mission-period.js";
import {
  missionSourceId,
  missionSourceOf,
} from "../missions/mission-progress.js";
import {
  type CoinSourceKind,
  type StoredCoinEntry,
  balanceOf,
} from "./coin-ledger.js";
import { tierSourceOf } from "./tier-coins.js";

export interface GainBadge {
  readonly category: AchievementCategory;
  readonly family: AchievementFamily;
  readonly tier: AchievementTier;
}

export interface Gain {
  readonly id: number;
  readonly kind: CoinSourceKind;
  readonly date: CalendarDate;
  readonly coins: number;
  readonly label: string;
  readonly badge: GainBadge | null;
  readonly category: AchievementCategory | null;
  readonly period: MissionPeriod | null;
}

export interface HistoryGains {
  readonly badges: number;
  readonly coins: number;
}

export interface PendingGains {
  readonly balance: number;
  readonly history: HistoryGains | null;
  readonly gains: readonly Gain[];
}

type GainSource = Pick<Gain, "badge" | "category" | "period">;

const NO_SOURCE: GainSource = { badge: null, category: null, period: null };

function badgeOf(
  sourceId: string,
  catalogue: readonly AchievementDefinition[],
): GainBadge | null {
  const source = tierSourceOf(sourceId);
  const definition = catalogue.find(
    (candidate) => candidate.id === source?.achievementId,
  );
  return source === null ||
    definition?.tiers.some(({ tier }) => tier === source.tier) !== true
    ? null
    : {
        category: definition.category,
        family: definition.family,
        tier: source.tier,
      };
}

function gainSourceOf(
  entry: StoredCoinEntry,
  catalogue: readonly AchievementDefinition[],
  missions: readonly DrawnMission[],
): GainSource {
  switch (entry.sourceKind) {
    case "achievement-tier": {
      const badge = badgeOf(entry.sourceId, catalogue);
      return { badge, category: badge?.category ?? null, period: null };
    }
    case "mission": {
      const source = missionSourceOf(entry.sourceId);
      const mission = missions.find(
        (candidate) => missionSourceId(candidate) === entry.sourceId,
      );
      return source === null
        ? NO_SOURCE
        : {
            badge: null,
            category: mission?.category ?? null,
            period: source.period,
          };
    }
    case "mission-bonus":
      return {
        badge: null,
        category: null,
        period: periodOfKey(entry.sourceId),
      };
    case "plan-occurrence":
    case "plan-period":
      return { badge: null, category: "plans", period: null };
  }
}

export function unshownGains(
  entries: readonly StoredCoinEntry[],
): readonly StoredCoinEntry[] {
  return entries
    .filter((entry) => !entry.shown && !entry.fromHistory && entry.amount > 0)
    .sort((left, right) => left.id - right.id);
}

export function unshownHistory(
  entries: readonly StoredCoinEntry[],
): readonly StoredCoinEntry[] {
  return entries.filter(
    (entry) => !entry.shown && entry.fromHistory && entry.amount > 0,
  );
}

export function pendingGains(
  entries: readonly StoredCoinEntry[],
  catalogue: readonly AchievementDefinition[],
  missions: readonly DrawnMission[],
): PendingGains {
  const history = unshownHistory(entries);
  return {
    balance: balanceOf(entries),
    history:
      history.length === 0
        ? null
        : {
            badges: history.filter(
              (entry) => entry.sourceKind === "achievement-tier",
            ).length,
            coins: balanceOf(history),
          },
    gains: unshownGains(entries).map((entry) => ({
      id: entry.id,
      kind: entry.sourceKind,
      date: entry.date,
      coins: entry.amount,
      label: entry.label,
      ...gainSourceOf(entry, catalogue, missions),
    })),
  };
}
