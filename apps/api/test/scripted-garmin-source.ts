import {
  type GarminSource,
  GarminSourceError,
  type GarminSourceErrorCode,
} from "../src/application/garmin/garmin-source.js";
import type {
  GarminActivity,
  GarminDailySummary,
  GarminSleep,
} from "../src/domain/garmin/garmin-records.js";
import type { DateRange } from "../src/domain/garmin/sync-range.js";

export type ScriptedResource = "dailySummaries" | "sleeps" | "activities";

interface ScriptedFailure {
  readonly resource: ScriptedResource;
  readonly afterBatches: number;
  readonly code: GarminSourceErrorCode;
}

export interface RequestedRange {
  readonly resource: ScriptedResource;
  readonly range: DateRange;
}

export class ScriptedGarminSource implements GarminSource {
  readonly requestedRanges: RequestedRange[] = [];
  dailySummaryBatches: (readonly GarminDailySummary[])[] = [];
  sleepBatches: (readonly GarminSleep[])[] = [];
  activityBatches: (readonly GarminActivity[])[] = [];
  private failure: ScriptedFailure | null = null;
  private requests = 0;
  private gate: Promise<void> = Promise.resolve();

  constructor(private readonly configured = true) {}

  failOn(
    resource: ScriptedResource,
    code: GarminSourceErrorCode,
    afterBatches = 0,
  ): this {
    this.failure = { resource, afterBatches, code };
    return this;
  }

  stopFailing(): this {
    this.failure = null;
    return this;
  }

  holdUntil(gate: Promise<void>): this {
    this.gate = gate;
    return this;
  }

  isConfigured(): boolean {
    return this.configured;
  }

  requestsMade(): number {
    return this.requests;
  }

  dailySummaries(
    range: DateRange,
  ): AsyncIterable<readonly GarminDailySummary[]> {
    return this.batches("dailySummaries", range, this.dailySummaryBatches);
  }

  sleeps(range: DateRange): AsyncIterable<readonly GarminSleep[]> {
    return this.batches("sleeps", range, this.sleepBatches);
  }

  activities(range: DateRange): AsyncIterable<readonly GarminActivity[]> {
    return this.batches("activities", range, this.activityBatches);
  }

  private async *batches<Item>(
    resource: ScriptedResource,
    range: DateRange,
    batches: readonly (readonly Item[])[],
  ): AsyncIterable<readonly Item[]> {
    this.requestedRanges.push({ resource, range });
    await this.gate;
    for (const [index, batch] of batches.entries()) {
      this.failIfDue(resource, index);
      this.requests += 1;
      yield batch;
    }
    this.failIfDue(resource, batches.length);
  }

  private failIfDue(resource: ScriptedResource, index: number): void {
    const failure = this.failure;
    if (failure?.resource === resource && failure.afterBatches === index) {
      this.requests += 1;
      throw new GarminSourceError(failure.code, `Scripted ${failure.code}`);
    }
  }
}
