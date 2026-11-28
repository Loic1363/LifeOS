import type { CalendarDate } from "../calendar/calendar-date.js";
import type { ScoreSources } from "../score/evolution-score.js";
import { evolutionScore } from "../score/evolution-score.js";
import { wholeTotal } from "../score/whole-score.js";
import type { AchievementDefinition } from "./achievements/achievement.js";
import { latestOf } from "./achievements/history.js";
import {
  type UnlockedTier,
  newlyUnlocked,
  standingOf,
} from "./achievements/standing.js";
import { type DailyXp, dailyXpOf, daysToFreeze } from "./experience.js";
import { type LevelUp, type XpEntry, newLevelUps } from "./level-ups.js";
import {
  type LifeHistory,
  achievementHistoryOf,
  firstCountedDay,
  scoreSourcesOf,
  traitSourcesOf,
} from "./life-history.js";
import {
  type TraitWeek,
  evaluateWeeks,
  weeksToEvaluate,
} from "./traits/trait-weeks.js";

export interface MilestoneRecords {
  readonly dailyXp: readonly DailyXp[];
  readonly unlockedTiers: readonly UnlockedTier[];
  readonly levelUps: readonly LevelUp[];
  readonly traitWeeks: readonly TraitWeek[];
}

export const NO_MILESTONE_RECORDS: MilestoneRecords = {
  dailyXp: [],
  unlockedTiers: [],
  levelUps: [],
  traitWeeks: [],
};

export function lastFrozenDay(records: MilestoneRecords): CalendarDate | null {
  return latestOf(records.dailyXp.map((day) => day.date));
}

export function lastEvaluatedWeek(
  records: MilestoneRecords,
): CalendarDate | null {
  return latestOf(records.traitWeeks.map((week) => week.weekStart));
}

export function xpEntriesOf(records: MilestoneRecords): readonly XpEntry[] {
  return [
    ...records.dailyXp.map((day) => ({ date: day.date, xp: day.xp })),
    ...records.unlockedTiers.map((tier) => ({
      date: tier.unlockedOn,
      xp: tier.xp,
    })),
  ];
}

export function totalXpIn(records: MilestoneRecords): number {
  return xpEntriesOf(records).reduce((total, entry) => total + entry.xp, 0);
}

export function dailyXpOn(sources: ScoreSources, date: CalendarDate): DailyXp {
  const score = wholeTotal(evolutionScore(sources, date));
  return { date, score, xp: dailyXpOf(score) };
}

export function withAdditions(
  records: MilestoneRecords,
  additions: MilestoneRecords,
): MilestoneRecords {
  return {
    dailyXp: [...records.dailyXp, ...additions.dailyXp],
    unlockedTiers: [...records.unlockedTiers, ...additions.unlockedTiers],
    levelUps: [...records.levelUps, ...additions.levelUps],
    traitWeeks: [...records.traitWeeks, ...additions.traitWeeks],
  };
}

export function milestoneAdditions(
  records: MilestoneRecords,
  history: LifeHistory,
  catalogue: readonly AchievementDefinition[],
  today: CalendarDate,
): MilestoneRecords {
  const firstDay = firstCountedDay(history);
  const scoreSources = scoreSourcesOf(history);
  const dailyXp = daysToFreeze(lastFrozenDay(records), firstDay, today).map(
    (date) => dailyXpOn(scoreSources, date),
  );
  const traitWeeks = evaluateWeeks(
    traitSourcesOf(history),
    weeksToEvaluate(lastEvaluatedWeek(records), firstDay, today),
    records.traitWeeks,
  );
  const achievementHistory = achievementHistoryOf(
    history,
    [...records.dailyXp, ...dailyXp],
    today,
  );
  const unlockedTiers = catalogue.flatMap((definition) =>
    newlyUnlocked(
      standingOf(definition, achievementHistory),
      records.unlockedTiers,
    ),
  );
  const levelUps = newLevelUps(
    xpEntriesOf(
      withAdditions(records, {
        dailyXp,
        unlockedTiers,
        levelUps: [],
        traitWeeks: [],
      }),
    ),
    records.levelUps,
  );
  return { dailyXp, unlockedTiers, levelUps, traitWeeks };
}
