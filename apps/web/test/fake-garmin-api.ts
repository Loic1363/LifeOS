import {
  isoWeekSchema,
  type CalendarDateText,
  type GarminActivity,
  type GarminDay,
  type GarminNight,
  type GarminStatusResponse,
  type GarminSync,
  type GarminSyncErrorCode,
  type RunningWeek,
} from "@lifeos/contracts";
import { addDays, addWeeks, isoWeekStart } from "../src/data";

const DAYS_PER_WEEK = 7;

export const UNCONFIGURED_STATUS: GarminStatusResponse = {
  configured: false,
  keyExpiresOn: null,
  keyDaysLeft: null,
  state: "idle",
  running: null,
  lastSync: null,
  lastSuccessAt: null,
  syncIntervalMinutes: 180,
};

export function garminSync(
  id: number,
  overrides: Partial<GarminSync> = {},
): GarminSync {
  return {
    id,
    trigger: "manual",
    startedAt: "2026-11-13T09:00:00.000Z",
    finishedAt: "2026-11-13T09:00:20.000Z",
    from: "2026-11-10",
    to: "2026-11-13",
    outcome: "succeeded",
    errorCode: null,
    requests: 6,
    counts: {
      dailySummaries: { created: 1, updated: 2 },
      sleep: { created: 1, updated: 0 },
      activities: { created: 0, updated: 0 },
    },
    ...overrides,
  };
}

export function garminNight(overrides: Partial<GarminNight> = {}): GarminNight {
  return {
    score: 78,
    totalSeconds: 25_920,
    deepSeconds: 5400,
    lightSeconds: 14_400,
    remSeconds: 6120,
    awakeSeconds: 600,
    startLocal: null,
    endLocal: null,
    ...overrides,
  };
}

export function emptyGarminDay(date: CalendarDateText): GarminDay {
  return {
    date,
    steps: null,
    restingHeartRate: null,
    minHeartRate: null,
    maxHeartRate: null,
    averageStress: null,
    bodyBatteryHighest: null,
    bodyBatteryLowest: null,
    activeKcal: null,
    moderateIntensityMinutes: null,
    vigorousIntensityMinutes: null,
    sleep: null,
    running: { distanceM: 0, runs: 0 },
  };
}

export function garminRun(
  activityId: number,
  date: CalendarDateText,
  distanceM: number,
  overrides: Partial<GarminActivity> = {},
): GarminActivity {
  return {
    activityId,
    typeKey: "running",
    name: "Run",
    isRun: true,
    date,
    startLocal: `${date}T18:30:00`,
    startUtc: `${date}T17:30:00.000Z`,
    distanceM,
    durationSeconds: 2640,
    movingDurationSeconds: 2600,
    averageSpeedMps: 3.1,
    paceSecondsPerKm: 322,
    averageHeartRate: 148,
    maxHeartRate: 171,
    calories: 600,
    elevationGainM: 40,
    ...overrides,
  };
}

export class FakeGarminApi {
  status: GarminStatusResponse = UNCONFIGURED_STATUS;
  syncsStarted = 0;
  failSyncStart = false;
  private readonly days = new Map<CalendarDateText, GarminDay>();
  private activities: GarminActivity[] = [];

  setDay(day: Partial<GarminDay> & { readonly date: CalendarDateText }): void {
    this.days.set(day.date, {
      ...(this.days.get(day.date) ?? emptyGarminDay(day.date)),
      ...day,
    });
  }

  addActivity(activity: GarminActivity): void {
    this.activities.push(activity);
    if (activity.isRun) {
      const day = this.day(activity.date);
      this.setDay({
        date: activity.date,
        running: {
          distanceM: day.running.distanceM + (activity.distanceM ?? 0),
          runs: day.running.runs + 1,
        },
      });
    }
  }

  holdsData(): boolean {
    return this.days.size > 0 || this.activities.length > 0;
  }

  finishSync(outcome: "succeeded" | "failed", errorCode?: GarminSyncErrorCode) {
    const running = this.status.running;
    if (running === null) {
      throw new Error("No Garmin sync is running");
    }
    const finished = garminSync(running.id, {
      outcome,
      errorCode: errorCode ?? null,
    });
    this.status = {
      ...this.status,
      state: "idle",
      running: null,
      lastSync: finished,
      lastSuccessAt:
        outcome === "succeeded"
          ? finished.finishedAt
          : this.status.lastSuccessAt,
    };
  }

  day(date: CalendarDateText): GarminDay {
    return this.days.get(date) ?? emptyGarminDay(date);
  }

  route(
    method: string,
    path: string,
    query: URLSearchParams,
  ): { status: number; body: unknown } | null {
    if (method === "GET" && path === "/garmin/status") {
      return { status: 200, body: this.status };
    }
    if (method === "POST" && path === "/garmin/sync") {
      return this.startSync();
    }
    const from = query.get("from") ?? "";
    const to = query.get("to") ?? "";
    if (method === "GET" && path === "/garmin/days") {
      const days = [];
      for (let date = from; date <= to; date = addDays(date, 1)) {
        days.push(this.day(date));
      }
      return { status: 200, body: { days } };
    }
    if (method === "GET" && path === "/garmin/activities") {
      const runsOnly = query.get("runs") === "true";
      return {
        status: 200,
        body: {
          activities: this.activities
            .filter(
              (activity) =>
                activity.date >= from &&
                activity.date <= to &&
                (!runsOnly || activity.isRun),
            )
            .sort((left, right) => left.startUtc.localeCompare(right.startUtc)),
        },
      };
    }
    if (method === "GET" && path === "/garmin/running-weeks") {
      return {
        status: 200,
        body: { weeks: this.runningWeeks(from, to, query.get("through")) },
      };
    }
    return null;
  }

  private startSync(): { status: number; body: unknown } {
    this.syncsStarted += 1;
    if (this.failSyncStart) {
      return {
        status: 500,
        body: {
          error: {
            code: "internal_error",
            message: "Something went wrong",
            issues: [],
          },
        },
      };
    }
    const running =
      this.status.running ??
      garminSync((this.status.lastSync?.id ?? 0) + 1, {
        outcome: "running",
        finishedAt: null,
        requests: 0,
      });
    this.status = { ...this.status, state: "running", running };
    return { status: 202, body: { sync: running } };
  }

  private runningWeeks(
    from: string,
    to: string,
    through: string | null,
  ): readonly RunningWeek[] {
    const weeks: RunningWeek[] = [];
    for (
      let week = isoWeekSchema.parse(from);
      week <= to;
      week = addWeeks(week, 1)
    ) {
      const start = isoWeekStart(week);
      const end = addDays(start, DAYS_PER_WEEK - 1);
      const last = through !== null && through < end ? through : end;
      const runs = this.activities.filter(
        (activity) =>
          activity.isRun && activity.date >= start && activity.date <= last,
      );
      weeks.push({
        isoWeek: week,
        from: start,
        to: last,
        distanceM: runs.reduce((sum, run) => sum + (run.distanceM ?? 0), 0),
        runs: runs.length,
      });
    }
    return weeks;
  }
}
