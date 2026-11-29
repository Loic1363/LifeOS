import type {
  FreshStartRepository,
  ResetPlan,
} from "../../application/fresh-start/fresh-start-repository.js";
import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import {
  type FreshStartRecord,
  type TrackingStart,
  milestonesStartAfter,
} from "../../domain/fresh-start/fresh-start-record.js";
import {
  type CategoryReset,
  type ResetCategory,
  resetCategoriesOf,
} from "../../domain/fresh-start/reset-categories.js";
import type { LoggedWeight } from "../../domain/weight/logged-weight.js";
import {
  fromDateColumn,
  fromDecimalColumn,
  toDateColumn,
} from "./calendar-date-column.js";
import type { Prisma, PrismaClient } from "./generated/prisma/client.js";

export const TRACKING_START_ID = 1;
export const REWARD_STATE_ID = 1;
export const RESET_TRANSACTION_TIMEOUT_MS = 120_000;
export const RESET_TRANSACTION_MAX_WAIT_MS = 15_000;

interface FreshStartRow {
  readonly performedAt: Date;
  readonly startDate: Date;
  readonly categories: readonly string[];
  readonly backupName: string;
  readonly backupCreatedAt: Date;
  readonly todayWeightKg: { toString(): string };
  readonly estimatedDays: number;
}

function toRecord(row: FreshStartRow): FreshStartRecord {
  return {
    performedAt: row.performedAt,
    startDate: fromDateColumn(row.startDate),
    categories: resetCategoriesOf(row.categories),
    backup: { name: row.backupName, createdAt: row.backupCreatedAt },
    todayWeightKg: fromDecimalColumn(row.todayWeightKg) ?? 0,
    estimatedDays: row.estimatedDays,
  };
}

const HOLDS_NOTHING = {
  weightKg: null,
  mood: null,
  energy: null,
  memo: null,
  drinks: { none: {} },
  outings: { none: {} },
} as const;

const WITHOUT_REAL_WEIGHT: Prisma.DayLogWhereInput = {
  OR: [{ weightKg: null }, { weightEstimated: true }],
};

type Transaction = Prisma.TransactionClient;

type CategoryDeletion = (
  transaction: Transaction,
  plan: ResetPlan,
) => Promise<void>;

async function deleteDrinks(transaction: Transaction): Promise<void> {
  await transaction.drinkTime.deleteMany();
  await transaction.drinkServing.deleteMany();
}

async function deleteOutings(transaction: Transaction): Promise<void> {
  await transaction.outingPerson.deleteMany();
  await transaction.outing.deleteMany();
}

async function deleteGymSessions(transaction: Transaction): Promise<void> {
  await transaction.gymSet.deleteMany();
  await transaction.gymWorkout.deleteMany();
}

async function clearDailyEntries(transaction: Transaction): Promise<void> {
  await transaction.dayLog.updateMany({
    where: {
      OR: [
        { mood: { not: null } },
        { energy: { not: null } },
        { memo: { not: null } },
      ],
    },
    data: { mood: null, energy: null, memo: null },
  });
}

async function restartMilestones(
  transaction: Transaction,
  plan: ResetPlan,
): Promise<void> {
  await transaction.milestoneCoinShown.deleteMany();
  await transaction.milestoneCoinEntry.deleteMany();
  await transaction.milestoneMission.deleteMany();
  await transaction.milestoneDailyXp.deleteMany();
  await transaction.milestoneAchievementTier.deleteMany();
  await transaction.milestoneLevelUp.deleteMany();
  await transaction.milestoneTraitWeek.deleteMany();
  const state = {
    missionsStart: toDateColumn(
      milestonesStartAfter(plan.startDate, plan.categories),
    ),
    historyGrantedAt: plan.performedAt,
  };
  await transaction.milestoneRewardState.upsert({
    where: { id: REWARD_STATE_ID },
    create: { id: REWARD_STATE_ID, ...state },
    update: state,
  });
}

async function deletePlanHistory(transaction: Transaction): Promise<void> {
  await transaction.planOccurrence.deleteMany();
}

const CATEGORY_DELETIONS: Readonly<Record<ResetCategory, CategoryDeletion>> = {
  drinks: deleteDrinks,
  outings: deleteOutings,
  gym: deleteGymSessions,
  daily: clearDailyEntries,
  milestones: restartMilestones,
  plans: deletePlanHistory,
};

async function writeTodayWeight(
  transaction: Transaction,
  plan: ResetPlan,
): Promise<void> {
  const date = toDateColumn(plan.startDate);
  const weight = { weightKg: plan.todayWeightKg, weightEstimated: false };
  await transaction.dayLog.upsert({
    where: { date },
    create: { date, ...weight },
    update: weight,
  });
}

async function writeEstimates(
  transaction: Transaction,
  estimates: readonly LoggedWeight[],
): Promise<void> {
  if (estimates.length === 0) {
    return;
  }
  await transaction.dayLog.createMany({
    data: estimates.map((estimate) => ({
      date: toDateColumn(estimate.date),
      weightKg: estimate.weightKg,
      weightEstimated: true,
    })),
    skipDuplicates: true,
  });
  for (const estimate of estimates) {
    await transaction.dayLog.updateMany({
      where: { date: toDateColumn(estimate.date), ...WITHOUT_REAL_WEIGHT },
      data: { weightKg: estimate.weightKg, weightEstimated: true },
    });
  }
}

export class PrismaFreshStartRepository implements FreshStartRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async load(): Promise<TrackingStart | null> {
    const row = await this.prisma.trackingStart.findUnique({
      where: { id: TRACKING_START_ID },
    });
    if (row?.startDate == null || row.resetAt === null) {
      return null;
    }
    const startDate = fromDateColumn(row.startDate);
    const reset = await this.latestReset();
    return {
      startDate,
      resetAt: row.resetAt,
      milestonesFrom:
        reset === null
          ? startDate
          : milestonesStartAfter(startDate, reset.categories),
    };
  }

  async latestReset(): Promise<FreshStartRecord | null> {
    const row = await this.prisma.freshStart.findFirst({
      orderBy: [{ performedAt: "desc" }, { id: "desc" }],
    });
    return row === null ? null : toRecord(row);
  }

  async listResets(): Promise<readonly CategoryReset[]> {
    const rows = await this.prisma.freshStart.findMany({
      select: { startDate: true, categories: true },
      orderBy: { id: "asc" },
    });
    return rows.map((row) => ({
      startDate: fromDateColumn(row.startDate),
      categories: resetCategoriesOf(row.categories),
    }));
  }

  async latestRealWeightBefore(
    date: CalendarDate,
  ): Promise<LoggedWeight | null> {
    const row = await this.prisma.dayLog.findFirst({
      where: {
        date: { lt: toDateColumn(date) },
        weightKg: { not: null },
        weightEstimated: false,
      },
      select: { date: true, weightKg: true },
      orderBy: { date: "desc" },
    });
    const weightKg = row === null ? null : fromDecimalColumn(row.weightKg);
    return row === null || weightKg === null
      ? null
      : { date: fromDateColumn(row.date), weightKg };
  }

  async realWeightOn(date: CalendarDate): Promise<number | null> {
    const row = await this.prisma.dayLog.findFirst({
      where: { date: toDateColumn(date), weightEstimated: false },
      select: { weightKg: true },
    });
    return row === null ? null : fromDecimalColumn(row.weightKg);
  }

  async reset(plan: ResetPlan): Promise<FreshStartRecord> {
    const row = await this.prisma.$transaction(
      async (transaction) => {
        for (const category of resetCategoriesOf(plan.categories)) {
          await CATEGORY_DELETIONS[category](transaction, plan);
        }
        await writeTodayWeight(transaction, plan);
        await writeEstimates(transaction, plan.estimates);
        await transaction.dayLog.deleteMany({ where: HOLDS_NOTHING });
        const start = {
          startDate: toDateColumn(plan.startDate),
          resetAt: plan.performedAt,
        };
        await transaction.trackingStart.upsert({
          where: { id: TRACKING_START_ID },
          create: { id: TRACKING_START_ID, ...start },
          update: start,
        });
        return transaction.freshStart.create({
          data: {
            performedAt: plan.performedAt,
            startDate: toDateColumn(plan.startDate),
            categories: [...plan.categories],
            backupName: plan.backup.name,
            backupCreatedAt: plan.backup.createdAt,
            todayWeightKg: plan.todayWeightKg,
            estimatedDays: plan.estimates.length,
          },
        });
      },
      {
        timeout: RESET_TRANSACTION_TIMEOUT_MS,
        maxWait: RESET_TRANSACTION_MAX_WAIT_MS,
      },
    );
    return toRecord(row);
  }

  async forgetAll(): Promise<void> {
    await this.prisma.$transaction(async (transaction) => {
      await transaction.freshStart.deleteMany();
      await transaction.trackingStart.updateMany({
        data: { startDate: null, resetAt: null },
      });
      await transaction.dayLog.updateMany({
        where: { weightEstimated: true },
        data: { weightKg: null, weightEstimated: false },
      });
      await transaction.dayLog.deleteMany({ where: HOLDS_NOTHING });
    });
  }
}
