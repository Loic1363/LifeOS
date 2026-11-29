import {
  type CalendarDate,
  calendarDatesEqual,
} from "../calendar/calendar-date.js";
import type { AchievementDefinition } from "./achievements/achievement.js";
import type { UnlockedTier } from "./achievements/standing.js";
import {
  type CoinEntry,
  type CoinSource,
  type StoredCoinEntry,
  balanceOf,
  entriesToAdd,
  holdsSource,
} from "./coins/coin-ledger.js";
import { planCoinEntries } from "./coins/plan-coins.js";
import { tierCoinEntries } from "./coins/tier-coins.js";
import type { LifeHistory } from "./life-history.js";
import {
  type DrawnMission,
  MISSION_PERIODS,
  type MissionBonuses,
  type MissionCatalogue,
  type MissionPeriod,
} from "./missions/mission.js";
import { drawMissions } from "./missions/mission-draw.js";
import { eligibleCategories } from "./missions/mission-eligibility.js";
import {
  evaluablePeriodStarts,
  hasStarted,
  periodKeyOf,
  periodStartOf,
  previousPeriodStart,
} from "./missions/mission-period.js";
import {
  type MissionProgress,
  missionSourceId,
  missionValue,
  progressOf,
  reachesAmount,
} from "./missions/mission-progress.js";

export interface RewardRecords {
  readonly coinEntries: readonly StoredCoinEntry[];
  readonly missions: readonly DrawnMission[];
  readonly missionsStart: CalendarDate | null;
  readonly historyGranted: boolean;
}

export interface RewardAdditions {
  readonly missions: readonly DrawnMission[];
  readonly coinEntries: readonly CoinEntry[];
}

export interface PeriodMissions {
  readonly period: MissionPeriod;
  readonly periodStart: CalendarDate;
  readonly missions: readonly MissionProgress[];
  readonly bonus: { readonly coins: number; readonly earned: boolean };
}

export interface CurrentMissions {
  readonly day: PeriodMissions;
  readonly week: PeriodMissions;
}

export const NO_REWARD_RECORDS: RewardRecords = {
  coinEntries: [],
  missions: [],
  missionsStart: null,
  historyGranted: false,
};

export const NO_REWARD_ADDITIONS: RewardAdditions = {
  missions: [],
  coinEntries: [],
};

export const BONUS_LABELS: Readonly<Record<MissionPeriod, string>> = {
  day: "All daily missions",
  week: "All weekly missions",
};

export function missionsOf(
  missions: readonly DrawnMission[],
  period: MissionPeriod,
  periodStart: CalendarDate,
): readonly DrawnMission[] {
  return missions
    .filter(
      (mission) =>
        mission.period === period &&
        calendarDatesEqual(mission.periodStart, periodStart),
    )
    .sort((left, right) => left.position - right.position);
}

export function missionSource(mission: DrawnMission): CoinSource {
  return { sourceKind: "mission", sourceId: missionSourceId(mission) };
}

export function bonusSource(
  period: MissionPeriod,
  periodStart: CalendarDate,
): CoinSource {
  return {
    sourceKind: "mission-bonus",
    sourceId: periodKeyOf(period, periodStart),
  };
}

function drawFor(
  period: MissionPeriod,
  periodStart: CalendarDate,
  known: readonly DrawnMission[],
  history: LifeHistory,
  catalogue: MissionCatalogue,
): readonly DrawnMission[] {
  return drawMissions({
    period,
    periodStart,
    definitions: catalogue.missions,
    previous: missionsOf(
      known,
      period,
      previousPeriodStart(period, periodStart),
    ),
    eligible: eligibleCategories(history.keptHistory ?? history, periodStart),
    goals: history.goals,
  });
}

function newDraws(
  stored: readonly DrawnMission[],
  history: LifeHistory,
  catalogue: MissionCatalogue,
  today: CalendarDate,
  missionsStart: CalendarDate,
): readonly DrawnMission[] {
  return MISSION_PERIODS.flatMap((period) =>
    evaluablePeriodStarts(period, today, missionsStart).reduce<
      readonly DrawnMission[]
    >(
      (drawn, periodStart) =>
        missionsOf(stored, period, periodStart).length > 0
          ? drawn
          : [
              ...drawn,
              ...drawFor(
                period,
                periodStart,
                [...stored, ...drawn],
                history,
                catalogue,
              ),
            ],
      [],
    ),
  );
}

function missionEntries(
  missions: readonly DrawnMission[],
  stored: readonly CoinSource[],
  history: LifeHistory,
  bonuses: MissionBonuses,
  today: CalendarDate,
  missionsStart: CalendarDate,
): readonly CoinEntry[] {
  return MISSION_PERIODS.flatMap((period) =>
    evaluablePeriodStarts(period, today, missionsStart).flatMap(
      (periodStart) => {
        const drawn = missionsOf(missions, period, periodStart);
        const completed = drawn
          .filter(
            (mission) =>
              !holdsSource(stored, missionSource(mission)) &&
              reachesAmount(
                missionValue(mission, history, missionsStart),
                mission.amount,
              ),
          )
          .map((mission): CoinEntry => ({
            ...missionSource(mission),
            date: today,
            amount: mission.coins,
            label: mission.name,
            fromHistory: false,
          }));
        const allDone =
          drawn.length > 0 &&
          drawn.every((mission) =>
            holdsSource([...stored, ...completed], missionSource(mission)),
          );
        const bonus: readonly CoinEntry[] =
          allDone && bonuses[period] > 0
            ? [
                {
                  ...bonusSource(period, periodStart),
                  date: today,
                  amount: bonuses[period],
                  label: BONUS_LABELS[period],
                  fromHistory: false,
                },
              ]
            : [];
        return [...completed, ...bonus];
      },
    ),
  );
}

export function rewardAdditions(
  records: RewardRecords,
  unlockedTiers: readonly UnlockedTier[],
  history: LifeHistory,
  achievements: readonly AchievementDefinition[],
  catalogue: MissionCatalogue,
  today: CalendarDate,
): RewardAdditions {
  const tierEntries = tierCoinEntries(
    unlockedTiers,
    achievements,
    !records.historyGranted,
  );
  const planEntries = planCoinEntries(
    history.plans,
    history.countedFrom ?? null,
    !records.historyGranted,
  );
  const { missionsStart } = records;
  if (missionsStart === null) {
    return {
      missions: [],
      coinEntries: entriesToAdd(
        [...tierEntries, ...planEntries],
        records.coinEntries,
      ),
    };
  }
  const missions = newDraws(
    records.missions,
    history,
    catalogue,
    today,
    missionsStart,
  );
  return {
    missions,
    coinEntries: entriesToAdd(
      [
        ...tierEntries,
        ...planEntries,
        ...missionEntries(
          [...records.missions, ...missions],
          records.coinEntries,
          history,
          catalogue.bonus,
          today,
          missionsStart,
        ),
      ],
      records.coinEntries,
    ),
  };
}

function periodMissions(
  period: MissionPeriod,
  records: RewardRecords,
  history: LifeHistory,
  catalogue: MissionCatalogue,
  today: CalendarDate,
): PeriodMissions {
  const periodStart = periodStartOf(period, today);
  const { missionsStart } = records;
  const stored = missionsOf(records.missions, period, periodStart);
  const missions =
    missionsStart === null || !hasStarted(period, periodStart, missionsStart)
      ? []
      : stored.length > 0
        ? stored
        : drawFor(period, periodStart, records.missions, history, catalogue);
  return {
    period,
    periodStart,
    missions: missions.map((mission) =>
      progressOf(
        mission,
        missionsStart === null
          ? 0
          : missionValue(mission, history, missionsStart),
        holdsSource(records.coinEntries, missionSource(mission)),
      ),
    ),
    bonus: {
      coins: catalogue.bonus[period],
      earned: holdsSource(
        records.coinEntries,
        bonusSource(period, periodStart),
      ),
    },
  };
}

export function currentMissions(
  records: RewardRecords,
  history: LifeHistory,
  catalogue: MissionCatalogue,
  today: CalendarDate,
): CurrentMissions {
  return {
    day: periodMissions("day", records, history, catalogue, today),
    week: periodMissions("week", records, history, catalogue, today),
  };
}

export function coinBalance(records: RewardRecords): number {
  return balanceOf(records.coinEntries);
}
