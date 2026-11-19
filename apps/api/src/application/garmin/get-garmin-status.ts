import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type { GarminSyncEntry } from "../../domain/garmin/garmin-sync.js";
import { keyDaysLeft } from "../../domain/garmin/key-expiry.js";
import type { Clock } from "../clock.js";
import { today } from "../day-log/day-date.js";
import type { GarminSource } from "./garmin-source.js";
import type { GarminSyncLog } from "./garmin-sync-log.js";
import type { SyncGarmin } from "./sync-garmin.js";

export interface GarminStatusView {
  readonly configured: boolean;
  readonly keyExpiresOn: CalendarDate | null;
  readonly keyDaysLeft: number | null;
  readonly running: GarminSyncEntry | null;
  readonly lastSync: GarminSyncEntry | null;
  readonly lastSuccessAt: Date | null;
  readonly syncIntervalMinutes: number;
}

export class GetGarminStatus {
  constructor(
    private readonly source: GarminSource,
    private readonly syncLog: GarminSyncLog,
    private readonly syncGarmin: SyncGarmin,
    private readonly keyExpiresOn: CalendarDate | null,
    private readonly clock: Clock,
    private readonly syncIntervalMinutes: number,
  ) {}

  async execute(): Promise<GarminStatusView> {
    const [lastSync, lastSucceeded] = await Promise.all([
      this.syncLog.latestFinished(),
      this.syncLog.latestSucceeded(),
    ]);
    return {
      configured: this.source.isConfigured(),
      keyExpiresOn: this.keyExpiresOn,
      keyDaysLeft: keyDaysLeft(this.keyExpiresOn, today(this.clock)),
      running: this.syncGarmin.running(),
      lastSync,
      lastSuccessAt: lastSucceeded?.finishedAt ?? null,
      syncIntervalMinutes: this.syncIntervalMinutes,
    };
  }
}
