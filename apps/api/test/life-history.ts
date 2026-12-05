import type { CalendarDate } from "../src/domain/calendar/calendar-date.js";
import { type DayLog, emptyDayLog } from "../src/domain/day/day-log.js";
import type { DrinkServing } from "../src/domain/day/drink-serving.js";
import { EMPTY_GOALS } from "../src/domain/goals/goals.js";
import type { AchievementCategory } from "../src/domain/milestones/achievements/achievement.js";
import type { LifeHistory } from "../src/domain/milestones/life-history.js";
import type {
  DrawnMission,
  MissionDefinition,
  MissionFamily,
  MissionPeriod,
} from "../src/domain/milestones/missions/mission.js";
import { BUILT_IN_ROWS } from "./gym-records.js";

export const GLASS_MILLILITRES = 250;

export function lifeHistoryWith(parts: Partial<LifeHistory> = {}): LifeHistory {
  return {
    days: [],
    sleeps: [],
    summaries: [],
    activities: [],
    workouts: [],
    exercises: BUILT_IN_ROWS,
    series: [],
    videos: [],
    books: [],
    words: [],
    plans: [],
    goals: EMPTY_GOALS,
    birthday: null,
    ...parts,
  };
}

export function glassesOfWater(quantity: number): DrinkServing {
  return {
    type: "water",
    sizeMl: GLASS_MILLILITRES,
    quantity,
    abvPercent: null,
  };
}

export function waterDay(date: CalendarDate, glasses: number): DayLog {
  return { ...emptyDayLog(date), drinks: [glassesOfWater(glasses)] };
}

export function fullDay(date: CalendarDate): DayLog {
  return {
    ...emptyDayLog(date),
    weightKg: 95,
    mood: 4,
    energy: 3,
    drinks: [glassesOfWater(1)],
  };
}

export function missionDefinition(
  id: string,
  parts: Partial<MissionDefinition> = {},
): MissionDefinition {
  return {
    id,
    period: "day",
    category: "gym",
    name: "{n} push-ups",
    family: "repetitions",
    parameters: {},
    amount: { kind: "fixed", value: 30 },
    coins: 10,
    ...parts,
  };
}

export function categoryMission(
  id: string,
  category: AchievementCategory,
  family: MissionFamily,
  period: MissionPeriod = "day",
): MissionDefinition {
  return missionDefinition(id, { category, family, period });
}

export function drawnMission(
  periodStart: CalendarDate,
  parts: Partial<DrawnMission> = {},
): DrawnMission {
  return {
    period: "day",
    periodStart,
    position: 1,
    missionId: "push-ups-30",
    category: "gym",
    family: "repetitions",
    parameters: { exercises: ["pushUp", "elevatedPushUp"] },
    name: "30 push-ups",
    amount: 30,
    coins: 10,
    ...parts,
  };
}
