import {
  type MilestoneRecords,
  NO_MILESTONE_RECORDS,
} from "../../domain/milestones/milestone-records.js";
import {
  NO_REWARD_ADDITIONS,
  type RewardAdditions,
} from "../../domain/milestones/reward-records.js";

export interface RunAdditions extends MilestoneRecords {
  readonly rewards: RewardAdditions;
}

export const NO_RUN_ADDITIONS: RunAdditions = {
  ...NO_MILESTONE_RECORDS,
  rewards: NO_REWARD_ADDITIONS,
};

export interface MilestonesRun {
  execute(): Promise<RunAdditions>;
}

export interface MilestonesRunObserver {
  runFinished(additions: RunAdditions): void;
  runFailed(error: unknown): void;
}

export const SILENT_MILESTONES_RUN_OBSERVER: MilestonesRunObserver = {
  runFinished: () => undefined,
  runFailed: () => undefined,
};

export class MilestonesRunner {
  private running: Promise<void> | null = null;
  private requestedAgain = false;
  private held = false;

  constructor(
    private readonly run: MilestonesRun,
    private readonly observer: MilestonesRunObserver = SILENT_MILESTONES_RUN_OBSERVER,
  ) {}

  request(): void {
    if (this.held || this.running !== null) {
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

  async exclusively<T>(work: () => Promise<T>): Promise<T> {
    while (this.running !== null) {
      await this.running;
    }
    this.held = true;
    try {
      return await work();
    } finally {
      this.held = false;
      if (this.takeRequest()) {
        this.request();
      }
    }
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
