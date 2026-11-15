import type { CalendarDate } from "../calendar/calendar-date.js";
import type { LocalDateTime } from "./local-date-time.js";

export type GarminPayload = Readonly<Record<string, unknown>>;

export interface GarminDailySummary {
  readonly date: CalendarDate;
  readonly garminUuid: string | null;
  readonly steps: number | null;
  readonly restingHeartRate: number | null;
  readonly minHeartRate: number | null;
  readonly maxHeartRate: number | null;
  readonly averageStress: number | null;
  readonly bodyBatteryHighest: number | null;
  readonly bodyBatteryLowest: number | null;
  readonly activeKcal: number | null;
  readonly moderateIntensityMinutes: number | null;
  readonly vigorousIntensityMinutes: number | null;
  readonly rawPayload: GarminPayload;
}

export interface GarminSleep {
  readonly date: CalendarDate;
  readonly garminSleepId: number | null;
  readonly score: number | null;
  readonly totalSeconds: number | null;
  readonly deepSeconds: number | null;
  readonly lightSeconds: number | null;
  readonly remSeconds: number | null;
  readonly awakeSeconds: number | null;
  readonly startUtc: Date | null;
  readonly endUtc: Date | null;
  readonly startLocal: LocalDateTime | null;
  readonly endLocal: LocalDateTime | null;
  readonly rawPayload: GarminPayload;
}

export interface GarminActivity {
  readonly activityId: number;
  readonly activityUuid: string | null;
  readonly typeKey: string;
  readonly name: string | null;
  readonly startLocal: LocalDateTime;
  readonly startUtc: Date;
  readonly distanceM: number | null;
  readonly durationSeconds: number | null;
  readonly movingDurationSeconds: number | null;
  readonly averageSpeedMps: number | null;
  readonly averageHeartRate: number | null;
  readonly maxHeartRate: number | null;
  readonly calories: number | null;
  readonly elevationGainM: number | null;
  readonly rawPayload: GarminPayload;
}

export interface GarminRecords {
  readonly dailySummaries: readonly GarminDailySummary[];
  readonly sleeps: readonly GarminSleep[];
  readonly activities: readonly GarminActivity[];
}
