import type { GoalsRepository } from "../../application/goals/goals-repository.js";
import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import { EMPTY_GOALS, type Goals } from "../../domain/goals/goals.js";
import {
  fromDateColumn,
  fromDecimalColumn,
  toDateColumn,
} from "./calendar-date-column.js";
import type { PrismaClient } from "./generated/prisma/client.js";

export const GOALS_ROW_ID = 1;

type DecimalColumn = { toString(): string } | null;

interface GoalsRow {
  readonly weeklyDrinkLimit: number | null;
  readonly weeklyAlcoholFreeDays: number | null;
  readonly weeklyRunningKm: DecimalColumn;
  readonly weeklyEnglishEpisodes: number | null;
  readonly weeklyEnglishHours: DecimalColumn;
  readonly weeklyPagesRead: number | null;
  readonly weeklyNewSenses: number | null;
  readonly weeklyOutings: number | null;
  readonly weeklyGymSessions: number | null;
  readonly nightlySleepMinutes: number | null;
  readonly bedtimeMinute: number | null;
  readonly planStartDate: Date | null;
  readonly planStartWeightKg: DecimalColumn;
  readonly targetWeightKg: DecimalColumn;
  readonly targetWeightDate: Date | null;
  readonly weeklyWeightChangeKg: DecimalColumn;
}

function fromOptionalDateColumn(value: Date | null): CalendarDate | null {
  return value === null ? null : fromDateColumn(value);
}

function toOptionalDateColumn(date: CalendarDate | null): Date | null {
  return date === null ? null : toDateColumn(date);
}

function toGoals(row: GoalsRow): Goals {
  return {
    weeklyDrinkLimit: row.weeklyDrinkLimit,
    weeklyAlcoholFreeDays: row.weeklyAlcoholFreeDays,
    weeklyRunningKm: fromDecimalColumn(row.weeklyRunningKm),
    weeklyEnglishEpisodes: row.weeklyEnglishEpisodes,
    weeklyEnglishHours: fromDecimalColumn(row.weeklyEnglishHours),
    weeklyPagesRead: row.weeklyPagesRead,
    weeklyNewSenses: row.weeklyNewSenses,
    weeklyOutings: row.weeklyOutings,
    weeklyGymSessions: row.weeklyGymSessions,
    nightlySleepMinutes: row.nightlySleepMinutes,
    bedtimeMinute: row.bedtimeMinute,
    planStartDate: fromOptionalDateColumn(row.planStartDate),
    planStartWeightKg: fromDecimalColumn(row.planStartWeightKg),
    targetWeightKg: fromDecimalColumn(row.targetWeightKg),
    targetWeightDate: fromOptionalDateColumn(row.targetWeightDate),
    weeklyWeightChangeKg: fromDecimalColumn(row.weeklyWeightChangeKg),
  };
}

function goalsColumns(goals: Goals) {
  return {
    weeklyDrinkLimit: goals.weeklyDrinkLimit,
    weeklyAlcoholFreeDays: goals.weeklyAlcoholFreeDays,
    weeklyRunningKm: goals.weeklyRunningKm,
    weeklyEnglishEpisodes: goals.weeklyEnglishEpisodes,
    weeklyEnglishHours: goals.weeklyEnglishHours,
    weeklyPagesRead: goals.weeklyPagesRead,
    weeklyNewSenses: goals.weeklyNewSenses,
    weeklyOutings: goals.weeklyOutings,
    weeklyGymSessions: goals.weeklyGymSessions,
    nightlySleepMinutes: goals.nightlySleepMinutes,
    bedtimeMinute: goals.bedtimeMinute,
    planStartDate: toOptionalDateColumn(goals.planStartDate),
    planStartWeightKg: goals.planStartWeightKg,
    targetWeightKg: goals.targetWeightKg,
    targetWeightDate: toOptionalDateColumn(goals.targetWeightDate),
    weeklyWeightChangeKg: goals.weeklyWeightChangeKg,
  };
}

export class PrismaGoalsRepository implements GoalsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async load(): Promise<Goals> {
    const row = await this.prisma.goals.findUnique({
      where: { id: GOALS_ROW_ID },
    });
    return row === null ? EMPTY_GOALS : toGoals(row);
  }

  async save(goals: Goals): Promise<void> {
    const columns = goalsColumns(goals);
    await this.prisma.goals.upsert({
      where: { id: GOALS_ROW_ID },
      create: { id: GOALS_ROW_ID, ...columns },
      update: columns,
    });
  }
}
