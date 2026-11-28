import type {
  FreshStartRepository,
  ResetPlan,
} from "../src/application/fresh-start/fresh-start-repository.js";
import {
  type CalendarDate,
  compareCalendarDates,
} from "../src/domain/calendar/calendar-date.js";
import {
  type FreshStartRecord,
  type TrackingStart,
  milestonesStartAfter,
} from "../src/domain/fresh-start/fresh-start-record.js";
import type { CategoryReset } from "../src/domain/fresh-start/reset-categories.js";
import type { LoggedWeight } from "../src/domain/weight/logged-weight.js";

export class FakeFreshStartRepository implements FreshStartRepository {
  readonly resets: FreshStartRecord[] = [];
  readonly plans: ResetPlan[] = [];
  weights: LoggedWeight[] = [];
  start: TrackingStart | null = null;
  failure: Error | null = null;

  load(): Promise<TrackingStart | null> {
    return Promise.resolve(this.start);
  }

  latestReset(): Promise<FreshStartRecord | null> {
    return Promise.resolve(this.resets.at(-1) ?? null);
  }

  listResets(): Promise<readonly CategoryReset[]> {
    return Promise.resolve(
      this.resets.map((reset) => ({
        startDate: reset.startDate,
        categories: reset.categories,
      })),
    );
  }

  private realWeights(): readonly LoggedWeight[] {
    return this.weights
      .filter((weight) => weight.estimated !== true)
      .sort((left, right) => compareCalendarDates(left.date, right.date));
  }

  latestRealWeightBefore(date: CalendarDate): Promise<LoggedWeight | null> {
    return Promise.resolve(
      this.realWeights()
        .filter((weight) => compareCalendarDates(weight.date, date) < 0)
        .at(-1) ?? null,
    );
  }

  realWeightOn(date: CalendarDate): Promise<number | null> {
    return Promise.resolve(
      this.realWeights().find(
        (weight) => compareCalendarDates(weight.date, date) === 0,
      )?.weightKg ?? null,
    );
  }

  reset(plan: ResetPlan): Promise<FreshStartRecord> {
    if (this.failure !== null) {
      return Promise.reject(this.failure);
    }
    const record: FreshStartRecord = {
      performedAt: plan.performedAt,
      startDate: plan.startDate,
      categories: plan.categories,
      backup: plan.backup,
      todayWeightKg: plan.todayWeightKg,
      estimatedDays: plan.estimates.length,
    };
    this.plans.push(plan);
    this.resets.push(record);
    this.start = {
      startDate: plan.startDate,
      resetAt: plan.performedAt,
      milestonesFrom: milestonesStartAfter(plan.startDate, plan.categories),
    };
    this.weights = [
      ...this.weights.filter(
        (weight) =>
          weight.estimated !== true &&
          compareCalendarDates(weight.date, plan.startDate) !== 0,
      ),
      ...plan.estimates.map((estimate) => ({ ...estimate, estimated: true })),
      { date: plan.startDate, weightKg: plan.todayWeightKg },
    ];
    return Promise.resolve(record);
  }

  forgetAll(): Promise<void> {
    this.resets.length = 0;
    this.start = null;
    this.weights = this.weights.filter((weight) => weight.estimated !== true);
    return Promise.resolve();
  }
}
