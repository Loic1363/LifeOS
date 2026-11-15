import type { GarminRecordRepository } from "../src/application/garmin/garmin-record-repository.js";
import {
  type CalendarDate,
  compareCalendarDates,
  formatCalendarDate,
} from "../src/domain/calendar/calendar-date.js";
import type {
  GarminActivity,
  GarminDailySummary,
  GarminPayload,
  GarminSleep,
} from "../src/domain/garmin/garmin-records.js";
import type { UpsertCounts } from "../src/domain/garmin/garmin-sync.js";
import { activityDate } from "../src/domain/garmin/running-distance.js";

function within(
  date: CalendarDate,
  from: CalendarDate,
  to: CalendarDate,
): boolean {
  return (
    compareCalendarDates(date, from) >= 0 && compareCalendarDates(date, to) <= 0
  );
}

class RecordTable<Item extends { readonly rawPayload: GarminPayload }> {
  private readonly rows = new Map<string, Item>();

  constructor(private readonly keyOf: (item: Item) => string) {}

  upsert(items: readonly Item[]): UpsertCounts {
    let created = 0;
    let updated = 0;
    for (const item of items) {
      const key = this.keyOf(item);
      const stored = this.rows.get(key);
      if (stored === undefined) {
        created += 1;
      } else if (
        JSON.stringify(stored.rawPayload) !== JSON.stringify(item.rawPayload)
      ) {
        updated += 1;
      }
      this.rows.set(key, item);
    }
    return { created, updated };
  }

  all(): readonly Item[] {
    return [...this.rows.values()];
  }

  clear(): void {
    this.rows.clear();
  }
}

export interface FakeGarminRecords {
  readonly dailySummaries?: readonly GarminDailySummary[];
  readonly sleeps?: readonly GarminSleep[];
  readonly activities?: readonly GarminActivity[];
}

export class FakeGarminRecordRepository implements GarminRecordRepository {
  readonly dailySummaries = new RecordTable<GarminDailySummary>((summary) =>
    formatCalendarDate(summary.date),
  );
  readonly sleeps = new RecordTable<GarminSleep>((sleep) =>
    formatCalendarDate(sleep.date),
  );
  readonly activities = new RecordTable<GarminActivity>((activity) =>
    String(activity.activityId),
  );
  readonly fetchTimes: Date[] = [];
  failNextUpsert: Error | null = null;

  constructor(records: FakeGarminRecords = {}) {
    this.dailySummaries.upsert(records.dailySummaries ?? []);
    this.sleeps.upsert(records.sleeps ?? []);
    this.activities.upsert(records.activities ?? []);
  }

  upsertDailySummaries(
    summaries: readonly GarminDailySummary[],
    fetchedAt: Date,
  ): Promise<UpsertCounts> {
    return this.write(fetchedAt, () => this.dailySummaries.upsert(summaries));
  }

  upsertSleeps(
    sleeps: readonly GarminSleep[],
    fetchedAt: Date,
  ): Promise<UpsertCounts> {
    return this.write(fetchedAt, () => this.sleeps.upsert(sleeps));
  }

  upsertActivities(
    activities: readonly GarminActivity[],
    fetchedAt: Date,
  ): Promise<UpsertCounts> {
    return this.write(fetchedAt, () => this.activities.upsert(activities));
  }

  findDailySummaries(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly GarminDailySummary[]> {
    return Promise.resolve(
      this.dailySummaries
        .all()
        .filter((summary) => within(summary.date, from, to))
        .sort((left, right) => compareCalendarDates(left.date, right.date)),
    );
  }

  findSleeps(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly GarminSleep[]> {
    return Promise.resolve(
      this.sleeps
        .all()
        .filter((sleep) => within(sleep.date, from, to))
        .sort((left, right) => compareCalendarDates(left.date, right.date)),
    );
  }

  findActivities(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<readonly GarminActivity[]> {
    return Promise.resolve(
      this.activities
        .all()
        .filter((activity) => within(activityDate(activity), from, to))
        .sort(
          (left, right) =>
            left.startUtc.getTime() - right.startUtc.getTime() ||
            left.activityId - right.activityId,
        ),
    );
  }

  holdsRecords(): Promise<boolean> {
    const count =
      this.dailySummaries.all().length +
      this.sleeps.all().length +
      this.activities.all().length;
    return Promise.resolve(count > 0);
  }

  removeAll(): Promise<void> {
    this.dailySummaries.clear();
    this.sleeps.clear();
    this.activities.clear();
    return Promise.resolve();
  }

  private write(
    fetchedAt: Date,
    upsert: () => UpsertCounts,
  ): Promise<UpsertCounts> {
    const failure = this.failNextUpsert;
    if (failure !== null) {
      this.failNextUpsert = null;
      return Promise.reject(failure);
    }
    this.fetchTimes.push(fetchedAt);
    return Promise.resolve(upsert());
  }
}
