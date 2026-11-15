import type {
  GarminSyncLog,
  GarminSyncResult,
} from "../../application/garmin/garmin-sync-log.js";
import {
  type GarminSyncEntry,
  type GarminSyncErrorCode,
  type GarminSyncTrigger,
  isGarminSyncErrorCode,
} from "../../domain/garmin/garmin-sync.js";
import type { DateRange } from "../../domain/garmin/sync-range.js";
import { fromDateColumn, toDateColumn } from "./calendar-date-column.js";
import type { Prisma, PrismaClient } from "./generated/prisma/client.js";

type SyncRow = Prisma.GarminSyncGetPayload<object>;

function errorCodeOf(value: string | null): GarminSyncErrorCode | null {
  return isGarminSyncErrorCode(value) ? value : null;
}

function toEntry(row: SyncRow): GarminSyncEntry {
  return {
    id: row.id,
    trigger: row.trigger,
    startedAt: row.startedAt,
    finishedAt: row.finishedAt,
    from: fromDateColumn(row.rangeFrom),
    to: fromDateColumn(row.rangeTo),
    outcome: row.outcome,
    errorCode: errorCodeOf(row.errorCode),
    requests: row.requests,
    counts: {
      dailySummaries: {
        created: row.dailySummariesCreated,
        updated: row.dailySummariesUpdated,
      },
      sleep: { created: row.sleepCreated, updated: row.sleepUpdated },
      activities: {
        created: row.activitiesCreated,
        updated: row.activitiesUpdated,
      },
    },
  };
}

const NEWEST_FIRST: Prisma.GarminSyncOrderByWithRelationInput[] = [
  { startedAt: "desc" },
  { id: "desc" },
];

export class PrismaGarminSyncLog implements GarminSyncLog {
  constructor(private readonly prisma: PrismaClient) {}

  async start(
    trigger: GarminSyncTrigger,
    range: DateRange,
    startedAt: Date,
  ): Promise<GarminSyncEntry> {
    const row = await this.prisma.garminSync.create({
      data: {
        trigger,
        startedAt,
        rangeFrom: toDateColumn(range.from),
        rangeTo: toDateColumn(range.to),
        outcome: "running",
      },
    });
    return toEntry(row);
  }

  async finish(id: number, result: GarminSyncResult): Promise<GarminSyncEntry> {
    const { counts } = result;
    const row = await this.prisma.garminSync.update({
      where: { id },
      data: {
        finishedAt: result.finishedAt,
        outcome: result.outcome,
        errorCode: result.errorCode,
        requests: result.requests,
        dailySummariesCreated: counts.dailySummaries.created,
        dailySummariesUpdated: counts.dailySummaries.updated,
        sleepCreated: counts.sleep.created,
        sleepUpdated: counts.sleep.updated,
        activitiesCreated: counts.activities.created,
        activitiesUpdated: counts.activities.updated,
      },
    });
    return toEntry(row);
  }

  async latest(): Promise<GarminSyncEntry | null> {
    const row = await this.prisma.garminSync.findFirst({
      orderBy: NEWEST_FIRST,
    });
    return row === null ? null : toEntry(row);
  }

  async latestFinished(): Promise<GarminSyncEntry | null> {
    const row = await this.prisma.garminSync.findFirst({
      where: { outcome: { not: "running" } },
      orderBy: NEWEST_FIRST,
    });
    return row === null ? null : toEntry(row);
  }

  async latestSucceeded(): Promise<GarminSyncEntry | null> {
    const row = await this.prisma.garminSync.findFirst({
      where: { outcome: "succeeded" },
      orderBy: NEWEST_FIRST,
    });
    return row === null ? null : toEntry(row);
  }

  async interruptRunning(finishedAt: Date): Promise<number> {
    const result = await this.prisma.garminSync.updateMany({
      where: { outcome: "running" },
      data: { outcome: "failed", errorCode: "interrupted", finishedAt },
    });
    return result.count;
  }

  async removeAll(): Promise<void> {
    await this.prisma.garminSync.deleteMany();
  }
}
