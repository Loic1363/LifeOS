import {
  type CallHandler,
  type ExecutionContext,
  Inject,
  Injectable,
  Logger,
  type NestInterceptor,
} from "@nestjs/common";
import { type Observable, tap } from "rxjs";
import type { GarminSyncObserver } from "../../application/garmin/sync-garmin.js";
import {
  type MilestonesRunObserver,
  MilestonesRunner,
} from "../../application/milestones/milestones-runner.js";
import type { GarminSyncEntry } from "../../domain/garmin/garmin-sync.js";
import type { MilestoneRecords } from "../../domain/milestones/milestone-records.js";

export const READ_METHODS: readonly string[] = ["GET", "HEAD", "OPTIONS"];

interface IncomingRequest {
  readonly method: string;
}

export function isChangeRequest(method: string): boolean {
  return !READ_METHODS.includes(method.toUpperCase());
}

@Injectable()
export class MilestonesAfterChangeInterceptor implements NestInterceptor {
  constructor(
    @Inject(MilestonesRunner) private readonly runner: MilestonesRunner,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const { method } = context.switchToHttp().getRequest<IncomingRequest>();
    return next.handle().pipe(
      tap({
        complete: () => {
          if (isChangeRequest(method)) {
            this.runner.request();
          }
        },
      }),
    );
  }
}

export class MilestonesAfterGarminSync implements GarminSyncObserver {
  constructor(
    private readonly inner: GarminSyncObserver,
    private readonly runner: Pick<MilestonesRunner, "request">,
  ) {}

  syncFinished(entry: GarminSyncEntry): void {
    this.inner.syncFinished(entry);
    if (entry.outcome === "succeeded") {
      this.runner.request();
    }
  }

  syncFailedUnexpectedly(entryId: number, error: unknown): void {
    this.inner.syncFailedUnexpectedly(entryId, error);
  }
}

export function runSummaryText(additions: MilestoneRecords): string | null {
  const parts = [
    [additions.dailyXp.length, "day(s) frozen"],
    [additions.traitWeeks.length, "trait state(s) stored"],
    [additions.unlockedTiers.length, "tier(s) unlocked"],
    [additions.levelUps.length, "level-up(s)"],
  ] as const;
  const added = parts.filter(([count]) => count > 0);
  return added.length === 0
    ? null
    : `Milestones: ${added.map(([count, words]) => `${String(count)} ${words}`).join(", ")}`;
}

export class LoggingMilestonesRunObserver implements MilestonesRunObserver {
  private readonly logger = new Logger("Milestones");

  runFinished(additions: MilestoneRecords): void {
    const text = runSummaryText(additions);
    if (text !== null) {
      this.logger.log(text);
    }
  }

  runFailed(error: unknown): void {
    const reason = error instanceof Error ? error.name : typeof error;
    this.logger.error(
      `The milestones could not be brought up to date (${reason})`,
    );
  }
}
