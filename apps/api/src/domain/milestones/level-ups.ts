import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import { FIRST_LEVEL, stageAt, totalXpToReach } from "./levels.js";

export interface XpEntry {
  readonly date: CalendarDate;
  readonly xp: number;
}

export interface LevelUp {
  readonly level: number;
  readonly newStage: number | null;
  readonly date: CalendarDate;
  readonly totalXp: number;
}

function inDateOrder(entries: readonly XpEntry[]): readonly XpEntry[] {
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort(
      (left, right) =>
        compareCalendarDates(left.entry.date, right.entry.date) ||
        left.index - right.index,
    )
    .map(({ entry }) => entry);
}

function laterOf(left: CalendarDate, right: CalendarDate | null): CalendarDate {
  return right !== null && compareCalendarDates(right, left) > 0 ? right : left;
}

export function totalXpOf(entries: readonly XpEntry[]): number {
  return entries.reduce((total, entry) => total + entry.xp, 0);
}

export function newLevelUps(
  entries: readonly XpEntry[],
  recorded: readonly LevelUp[],
): readonly LevelUp[] {
  const highestRecorded = recorded.reduce(
    (highest, levelUp) => Math.max(highest, levelUp.level),
    FIRST_LEVEL,
  );
  let lastDate = recorded.reduce<CalendarDate | null>(
    (latest, levelUp) => laterOf(levelUp.date, latest),
    null,
  );
  const reached: LevelUp[] = [];
  let level = FIRST_LEVEL;
  let totalXp = 0;
  for (const entry of inDateOrder(entries)) {
    totalXp += entry.xp;
    while (totalXpToReach(level + 1) <= totalXp) {
      level += 1;
      if (level > highestRecorded) {
        lastDate = laterOf(entry.date, lastDate);
        const stage = stageAt(level);
        reached.push({
          level,
          newStage: stage === stageAt(level - 1) ? null : stage,
          date: lastDate,
          totalXp,
        });
      }
    }
  }
  return reached;
}
