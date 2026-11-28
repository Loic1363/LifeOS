import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type {
  BackupReference,
  FreshStartRecord,
} from "../../domain/fresh-start/fresh-start-record.js";
import type {
  CategoryReset,
  ResetCategory,
} from "../../domain/fresh-start/reset-categories.js";
import type { LoggedWeight } from "../../domain/weight/logged-weight.js";
import type { TrackingStartReader } from "./tracking-start-reader.js";

export interface ResetPlan {
  readonly performedAt: Date;
  readonly startDate: CalendarDate;
  readonly categories: readonly ResetCategory[];
  readonly todayWeightKg: number;
  readonly estimates: readonly LoggedWeight[];
  readonly backup: BackupReference;
}

export interface FreshStartRepository extends TrackingStartReader {
  latestReset(): Promise<FreshStartRecord | null>;
  listResets(): Promise<readonly CategoryReset[]>;
  latestRealWeightBefore(date: CalendarDate): Promise<LoggedWeight | null>;
  realWeightOn(date: CalendarDate): Promise<number | null>;
  reset(plan: ResetPlan): Promise<FreshStartRecord>;
  forgetAll(): Promise<void>;
}

export type FreshStartEraser = Pick<FreshStartRepository, "forgetAll">;

export const NOTHING_TO_FORGET: FreshStartEraser = {
  forgetAll: () => Promise.resolve(),
};

export const FRESH_START_REPOSITORY = Symbol("FreshStartRepository");
