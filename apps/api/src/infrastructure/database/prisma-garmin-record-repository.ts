import type { GarminRecordRepository } from "../../application/garmin/garmin-record-repository.js";
import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type {
  GarminActivity,
  GarminDailySummary,
  GarminPayload,
  GarminSleep,
} from "../../domain/garmin/garmin-records.js";
import type { UpsertCounts } from "../../domain/garmin/garmin-sync.js";
import { dateOfLocalDateTime } from "../../domain/garmin/local-date-time.js";
import { fromDateColumn, toDateColumn } from "./calendar-date-column.js";
import type { Prisma, PrismaClient } from "./generated/prisma/client.js";
import {
  fromLocalDateTimeColumn,
  fromOptionalLocalDateTimeColumn,
  toLocalDateTimeColumn,
  toOptionalLocalDateTimeColumn,
} from "./local-date-time-column.js";
import { sameJson } from "./same-json.js";

type Transaction = Prisma.TransactionClient;
type DailySummaryRow = Prisma.GarminDailySummaryGetPayload<object>;
type SleepRow = Prisma.GarminSleepGetPayload<object>;
type ActivityRow = Prisma.GarminActivityGetPayload<object>;

const TRANSACTION_TIMEOUT_MILLISECONDS = 120_000;

interface StoredPayload {
  readonly key: string;
  readonly rawPayload: unknown;
}

interface BatchWriter<Item> {
  readonly keyOf: (item: Item) => string;
  readonly readStored: (
    transaction: Transaction,
    items: readonly Item[],
  ) => Promise<readonly StoredPayload[]>;
  readonly write: (
    transaction: Transaction,
    item: Item,
    fetchedAt: Date,
  ) => Promise<unknown>;
}

function lastOfEachKey<Item>(
  items: readonly Item[],
  keyOf: (item: Item) => string,
): readonly Item[] {
  return [...new Map(items.map((item) => [keyOf(item), item])).values()];
}

function countUpserts<Item extends { readonly rawPayload: GarminPayload }>(
  items: readonly Item[],
  keyOf: (item: Item) => string,
  stored: readonly StoredPayload[],
): UpsertCounts {
  const storedByKey = new Map(stored.map((row) => [row.key, row.rawPayload]));
  let created = 0;
  let updated = 0;
  for (const item of items) {
    const key = keyOf(item);
    if (!storedByKey.has(key)) {
      created += 1;
    } else if (!sameJson(storedByKey.get(key), item.rawPayload)) {
      updated += 1;
    }
  }
  return { created, updated };
}

function jsonColumn(payload: GarminPayload): Prisma.InputJsonValue {
  return payload as Prisma.InputJsonValue;
}

function payloadOf(value: unknown): GarminPayload {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as GarminPayload)
    : {};
}

function dateKey(date: CalendarDate): string {
  return toDateColumn(date).toISOString();
}

function dateRange(from: CalendarDate, to: CalendarDate) {
  return { gte: toDateColumn(from), lte: toDateColumn(to) };
}

function dailySummaryColumns(summary: GarminDailySummary) {
  return {
    garminUuid: summary.garminUuid,
    steps: summary.steps,
    restingHeartRate: summary.restingHeartRate,
    minHeartRate: summary.minHeartRate,
    maxHeartRate: summary.maxHeartRate,
    averageStress: summary.averageStress,
    bodyBatteryHighest: summary.bodyBatteryHighest,
    bodyBatteryLowest: summary.bodyBatteryLowest,
    activeKcal: summary.activeKcal,
    moderateIntensityMinutes: summary.moderateIntensityMinutes,
    vigorousIntensityMinutes: summary.vigorousIntensityMinutes,
    rawPayload: jsonColumn(summary.rawPayload),
  };
}

function sleepColumns(sleep: GarminSleep) {
  return {
    garminSleepId:
      sleep.garminSleepId === null ? null : BigInt(sleep.garminSleepId),
    score: sleep.score,
    totalSeconds: sleep.totalSeconds,
    deepSeconds: sleep.deepSeconds,
    lightSeconds: sleep.lightSeconds,
    remSeconds: sleep.remSeconds,
    awakeSeconds: sleep.awakeSeconds,
    startUtc: sleep.startUtc,
    endUtc: sleep.endUtc,
    startLocal: toOptionalLocalDateTimeColumn(sleep.startLocal),
    endLocal: toOptionalLocalDateTimeColumn(sleep.endLocal),
    rawPayload: jsonColumn(sleep.rawPayload),
  };
}

function activityColumns(activity: GarminActivity) {
  return {
    activityUuid: activity.activityUuid,
    typeKey: activity.typeKey,
    name: activity.name,
    localDate: toDateColumn(dateOfLocalDateTime(activity.startLocal)),
    startLocal: toLocalDateTimeColumn(activity.startLocal),
    startUtc: activity.startUtc,
    distanceM: activity.distanceM,
    durationSeconds: activity.durationSeconds,
    movingDurationSeconds: activity.movingDurationSeconds,
    averageSpeedMps: activity.averageSpeedMps,
    averageHeartRate: activity.averageHeartRate,
    maxHeartRate: activity.maxHeartRate,
    calories: activity.calories,
    elevationGainM: activity.elevationGainM,
    rawPayload: jsonColumn(activity.rawPayload),
  };
}

function toDailySummary(row: DailySummaryRow): GarminDailySummary {
  return {
    date: fromDateColumn(row.date),
    garminUuid: row.garminUuid,
    steps: row.steps,
    restingHeartRate: row.restingHeartRate,
    minHeartRate: row.minHeartRate,
    maxHeartRate: row.maxHeartRate,
    averageStress: row.averageStress,
    bodyBatteryHighest: row.bodyBatteryHighest,
    bodyBatteryLowest: row.bodyBatteryLowest,
    activeKcal: row.activeKcal,
    moderateIntensityMinutes: row.moderateIntensityMinutes,
    vigorousIntensityMinutes: row.vigorousIntensityMinutes,
    rawPayload: payloadOf(row.rawPayload),
  };
}

function toSleep(row: SleepRow): GarminSleep {
  return {
    date: fromDateColumn(row.date),
    garminSleepId:
      row.garminSleepId === null ? null : Number(row.garminSleepId),
    score: row.score,
    totalSeconds: row.totalSeconds,
    deepSeconds: row.deepSeconds,
    lightSeconds: row.lightSeconds,
    remSeconds: row.remSeconds,
    awakeSeconds: row.awakeSeconds,
    startUtc: row.startUtc,
    endUtc: row.endUtc,
    startLocal: fromOptionalLocalDateTimeColumn(row.startLocal),
    endLocal: fromOptionalLocalDateTimeColumn(row.endLocal),
    rawPayload: payloadOf(row.rawPayload),
  };
}

function toActivity(row: ActivityRow): GarminActivity {
  return {
    activityId: Number(row.activityId),
    activityUuid: row.activityUuid,
    typeKey: row.typeKey,
    name: row.name,
    startLocal: fromLocalDateTimeColumn(row.startLocal),
    startUtc: row.startUtc,
    distanceM: row.distanceM,
    durationSeconds: row.durationSeconds,
    movingDurationSeconds: row.movingDurationSeconds,
    averageSpeedMps: row.averageSpeedMps,
    averageHeartRate: row.averageHeartRate,
    maxHeartRate: row.maxHeartRate,
    calories: row.calories,
    elevationGainM: row.elevationGainM,
    rawPayload: payloadOf(row.rawPayload),
  };
}

const DAILY_SUMMARY_WRITER: BatchWriter<GarminDailySummary> = {
  keyOf: (summary) => dateKey(summary.date),
  readStored: async (transaction, items) => {
    const rows = await transaction.garminDailySummary.findMany({
      where: { date: { in: items.map((item) => toDateColumn(item.date)) } },
      select: { date: true, rawPayload: true },
    });
    return rows.map((row) => ({
      key: row.date.toISOString(),
      rawPayload: row.rawPayload,
    }));
  },
  write: (transaction, summary, fetchedAt) => {
    const date = toDateColumn(summary.date);
    const columns = { ...dailySummaryColumns(summary), fetchedAt };
    return transaction.garminDailySummary.upsert({
      where: { date },
      create: { date, ...columns },
      update: columns,
    });
  },
};

const SLEEP_WRITER: BatchWriter<GarminSleep> = {
  keyOf: (sleep) => dateKey(sleep.date),
  readStored: async (transaction, items) => {
    const rows = await transaction.garminSleep.findMany({
      where: { date: { in: items.map((item) => toDateColumn(item.date)) } },
      select: { date: true, rawPayload: true },
    });
    return rows.map((row) => ({
      key: row.date.toISOString(),
      rawPayload: row.rawPayload,
    }));
  },
  write: (transaction, sleep, fetchedAt) => {
    const date = toDateColumn(sleep.date);
    const columns = { ...sleepColumns(sleep), fetchedAt };
    return transaction.garminSleep.upsert({
      where: { date },
      create: { date, ...columns },
      update: columns,
    });
  },
};

const ACTIVITY_WRITER: BatchWriter<GarminActivity> = {
  keyOf: (activity) => String(activity.activityId),
  readStored: async (transaction, items) => {
    const rows = await transaction.garminActivity.findMany({
      where: {
        activityId: { in: items.map((item) => BigInt(item.activityId)) },
      },
      select: { activityId: true, rawPayload: true },
    });
    return rows.map((row) => ({
      key: String(row.activityId),
      rawPayload: row.rawPayload,
    }));
  },
  write: (transaction, activity, fetchedAt) => {
    const activityId = BigInt(activity.activityId);
    const columns = { ...activityColumns(activity), fetchedAt };
    return transaction.garminActivity.upsert({
      where: { activityId },
      create: { activityId, ...columns },
      update: columns,
    });
  },
};

export class PrismaGarminRecordRepository implements GarminRecordRepository {
  constructor(private readonly prisma: PrismaClient) {}

  upsertDailySummaries(
    summaries: readonly GarminDailySummary[],
    fetchedAt: Date,
  ): Promise<UpsertCounts> {
    return this.upsertBatch(summaries, fetchedAt, DAILY_SUMMARY_WRITER);
  }

  upsertSleeps(
    sleeps: readonly GarminSleep[],
    fetchedAt: Date,
  ): Promise<UpsertCounts> {
    return this.upsertBatch(sleeps, fetchedAt, SLEEP_WRITER);
  }

  upsertActivities(
    activities: readonly GarminActivity[],
    fetchedAt: Date,
  ): Promise<UpsertCounts> {
    return this.upsertBatch(activities, fetchedAt, ACTIVITY_WRITER);
  }

  async findDailySummaries(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly GarminDailySummary[]> {
    const rows = await this.prisma.garminDailySummary.findMany({
      where: { date: dateRange(from, to) },
      orderBy: { date: "asc" },
    });
    return rows.map(toDailySummary);
  }

  async findSleeps(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly GarminSleep[]> {
    const rows = await this.prisma.garminSleep.findMany({
      where: { date: dateRange(from, to) },
      orderBy: { date: "asc" },
    });
    return rows.map(toSleep);
  }

  async findActivities(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly GarminActivity[]> {
    const rows = await this.prisma.garminActivity.findMany({
      where: { localDate: dateRange(from, to) },
      orderBy: [{ startUtc: "asc" }, { activityId: "asc" }],
    });
    return rows.map(toActivity);
  }

  async holdsRecords(): Promise<boolean> {
    const [summaries, sleeps, activities] = await Promise.all([
      this.prisma.garminDailySummary.count(),
      this.prisma.garminSleep.count(),
      this.prisma.garminActivity.count(),
    ]);
    return summaries + sleeps + activities > 0;
  }

  async removeAll(): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.garminDailySummary.deleteMany(),
      this.prisma.garminSleep.deleteMany(),
      this.prisma.garminActivity.deleteMany(),
    ]);
  }

  private upsertBatch<Item extends { readonly rawPayload: GarminPayload }>(
    items: readonly Item[],
    fetchedAt: Date,
    writer: BatchWriter<Item>,
  ): Promise<UpsertCounts> {
    const unique = lastOfEachKey(items, writer.keyOf);
    return this.prisma.$transaction(
      async (transaction) => {
        const stored = await writer.readStored(transaction, unique);
        const counts = countUpserts(unique, writer.keyOf, stored);
        for (const item of unique) {
          await writer.write(transaction, item, fetchedAt);
        }
        return counts;
      },
      { timeout: TRANSACTION_TIMEOUT_MILLISECONDS },
    );
  }
}
