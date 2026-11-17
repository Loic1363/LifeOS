import type { MilestoneRecords } from "../../domain/milestones/milestone-records.js";

export interface MilestonesRun {
  execute(): Promise<MilestoneRecords>;
}

export interface MilestonesRunObserver {
  runFinished(additions: MilestoneRecords): void;
  runFailed(error: unknown): void;
}

export const SILENT_MILESTONES_RUN_OBSERVER: MilestonesRunObserver = {
  runFinished: () => undefined,
  runFailed: () => undefined,
};

export class MilestonesRunner {
  private running: Promise<void> | null = null;
  private requestedAgain = false;

  constructor(
    private readonly run: MilestonesRun,
    private readonly observer: MilestonesRunObserver = SILENT_MILESTONES_RUN_OBSERVER,
  ) {}

  request(): void {
    if (this.running !== null) {
      this.requestedAgain = true;
      return;
    }
    this.running = this.runUntilSettled().finally(() => {
      this.running = null;
    });
  }

  settled(): Promise<void> {
    return this.running ?? Promise.resolve();
  }

  private takeRequest(): boolean {
    const requested = this.requestedAgain;
    this.requestedAgain = false;
    return requested;
  }

  private async runUntilSettled(): Promise<void> {
    for (let due = true; due; due = this.takeRequest()) {
      try {
        this.observer.runFinished(await this.run.execute());
      } catch (error) {
        this.observer.runFailed(error);
      }
    }
  }
}
