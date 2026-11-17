import { describe, expect, it } from "vitest";
import {
  type MilestoneRecords,
  NO_MILESTONE_RECORDS,
} from "../../domain/milestones/milestone-records.js";
import {
  type MilestonesRunObserver,
  MilestonesRunner,
} from "./milestones-runner.js";

class ControlledRun {
  started = 0;
  private finishCurrent: ((records: MilestoneRecords) => void) | null = null;
  private failCurrent: ((error: unknown) => void) | null = null;

  execute(): Promise<MilestoneRecords> {
    this.started += 1;
    return new Promise((resolve, reject) => {
      this.finishCurrent = resolve;
      this.failCurrent = reject;
    });
  }

  finish(): void {
    this.finishCurrent?.(NO_MILESTONE_RECORDS);
  }

  fail(): void {
    this.failCurrent?.(new Error("database down"));
  }
}

class RecordingObserver implements MilestonesRunObserver {
  finished = 0;
  readonly failures: unknown[] = [];

  runFinished(): void {
    this.finished += 1;
  }

  runFailed(error: unknown): void {
    this.failures.push(error);
  }
}

async function turn(): Promise<void> {
  await new Promise((resolve) => {
    setImmediate(resolve);
  });
}

describe("MilestonesRunner", () => {
  it("runs once per request when nothing is running", async () => {
    const run = new ControlledRun();
    const runner = new MilestonesRunner(run);

    runner.request();
    run.finish();
    await runner.settled();
    runner.request();
    run.finish();
    await runner.settled();

    expect(run.started).toBe(2);
  });

  it("runs one at a time and once more for the requests received meanwhile", async () => {
    const run = new ControlledRun();
    const observer = new RecordingObserver();
    const runner = new MilestonesRunner(run, observer);

    runner.request();
    runner.request();
    runner.request();
    expect(run.started).toBe(1);
    run.finish();
    await turn();
    expect(run.started).toBe(2);
    run.finish();
    await runner.settled();

    expect(run.started).toBe(2);
    expect(observer.finished).toBe(2);
  });

  it("lets a read wait for the run in progress, and not wait otherwise", async () => {
    const run = new ControlledRun();
    const runner = new MilestonesRunner(run);
    let settled = false;

    await runner.settled();
    runner.request();
    void runner.settled().then(() => {
      settled = true;
    });
    await turn();
    expect(settled).toBe(false);
    run.finish();
    await turn();

    expect(settled).toBe(true);
  });

  it("reports a failed run and keeps running afterwards", async () => {
    const run = new ControlledRun();
    const observer = new RecordingObserver();
    const runner = new MilestonesRunner(run, observer);

    runner.request();
    run.fail();
    await runner.settled();
    runner.request();
    run.finish();
    await runner.settled();

    expect(observer.failures).toHaveLength(1);
    expect(observer.finished).toBe(1);
  });
});
