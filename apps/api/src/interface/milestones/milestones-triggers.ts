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
  type RunAdditions,
} from "../../application/milestones/milestones-runner.js";
import type { GarminSyncEntry } from "../../domain/garmin/garmin-sync.js";
import { balanceOf } from "../../domain/milestones/coins/coin-ledger.js";
import { API_PREFIX } from "../api-prefix.js";

export const READ_METHODS: readonly string[] = ["GET", "HEAD", "OPTIONS"];

interface IncomingRequest {
  readonly method: string;
  readonly originalUrl?: string;
  readonly url?: string;
}

const FILES_ADDRESSES = new RegExp(`^/${API_PREFIX}/files(-lock)?([/?]|$)`);

const PLAN_PREVIEW_ADDRESS = new RegExp(
  `^/${API_PREFIX}/plans/preview([/?]|$)`,
);

export function isFilesRequest(address: string): boolean {
  return FILES_ADDRESSES.test(address);
}

export function changesNothingCounted(address: string): boolean {
  return isFilesRequest(address) || PLAN_PREVIEW_ADDRESS.test(address);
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
    const request = context.switchToHttp().getRequest<IncomingRequest>();
    const asksForRun =
      isChangeRequest(request.method) &&
      !changesNothingCounted(request.originalUrl ?? request.url ?? "");
    return next.handle().pipe(
      tap({
        complete: () => {
          if (asksForRun) {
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

export function runSummaryText(additions: RunAdditions): string | null {
  const parts = [
    [additions.dailyXp.length, "day(s) frozen"],
    [additions.traitWeeks.length, "trait state(s) stored"],
    [additions.unlockedTiers.length, "tier(s) unlocked"],
    [additions.levelUps.length, "level-up(s)"],
    [additions.rewards.missions.length, "mission(s) drawn"],
    [balanceOf(additions.rewards.coinEntries), "coin(s) earned"],
  ] as const;
  const added = parts.filter(([count]) => count > 0);
  return added.length === 0
    ? null
    : `Milestones: ${added.map(([count, words]) => `${String(count)} ${words}`).join(", ")}`;
}

export class LoggingMilestonesRunObserver implements MilestonesRunObserver {
  private readonly logger = new Logger("Milestones");

  runFinished(additions: RunAdditions): void {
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
