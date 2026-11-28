import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import type { FreshStartRecord } from "../../domain/fresh-start/fresh-start-record.js";
import {
  type CategoryStarts,
  categoryStarts,
} from "../../domain/fresh-start/reset-categories.js";
import {
  type ScoreBuildUp,
  scoreBuildUp,
} from "../../domain/fresh-start/score-build-up.js";
import {
  type ChosenBackup,
  type UndoStanding,
  undoStanding,
  withinUndoWindow,
} from "../../domain/fresh-start/undo-window.js";
import type { LoggedWeight } from "../../domain/weight/logged-weight.js";
import { missingDayCount } from "../../domain/weight/weight-completion.js";
import type { Clock } from "../clock.js";
import { UPDATER_UNREACHABLE_MESSAGE } from "../updates/updates-error.js";
import {
  type UpdaterClient,
  UpdaterRefusedError,
  UpdaterUnavailableError,
} from "../updates/updates-ports.js";
import type { FreshStartRepository } from "./fresh-start-repository.js";
import { RESET_NEEDS_UPDATER_MESSAGE } from "./reset-statistics.js";

export interface ResetWithUndo {
  readonly reset: FreshStartRecord;
  readonly undo: UndoStanding;
}

export interface FreshStartOverview {
  readonly today: CalendarDate;
  readonly available: boolean;
  readonly unavailableReason: string | null;
  readonly trackingStartDate: CalendarDate | null;
  readonly categoryStarts: CategoryStarts;
  readonly lastWeight: LoggedWeight | null;
  readonly todayWeightKg: number | null;
  readonly missingWeightDays: number;
  readonly lastReset: ResetWithUndo | null;
  readonly scoreBuildUp: ScoreBuildUp | null;
}

interface UpdaterReach {
  readonly reachable: boolean;
  readonly reason: string | null;
}

export class GetFreshStart {
  constructor(
    private readonly repository: FreshStartRepository,
    private readonly updater: UpdaterClient,
    private readonly clock: Clock,
  ) {}

  private async reach(): Promise<UpdaterReach> {
    if (!this.updater.configured) {
      return { reachable: false, reason: RESET_NEEDS_UPDATER_MESSAGE };
    }
    try {
      await this.updater.state();
      return { reachable: true, reason: null };
    } catch (error) {
      if (error instanceof UpdaterUnavailableError) {
        return { reachable: false, reason: UPDATER_UNREACHABLE_MESSAGE };
      }
      throw error;
    }
  }

  private async chosenBackup(
    reach: UpdaterReach,
  ): Promise<ChosenBackup | null> {
    if (!reach.reachable) {
      return null;
    }
    try {
      const plan = await this.updater.resetUndoPlan();
      return {
        name: plan.backup?.name ?? null,
        refusal: plan.refusal?.message ?? null,
      };
    } catch (error) {
      if (error instanceof UpdaterRefusedError) {
        return { name: null, refusal: error.message };
      }
      if (error instanceof UpdaterUnavailableError) {
        return null;
      }
      throw error;
    }
  }

  async lastReset(): Promise<ResetWithUndo | null> {
    const reset = await this.repository.latestReset();
    if (reset === null) {
      return null;
    }
    const now = this.clock.now();
    if (!withinUndoWindow(reset.performedAt, now)) {
      return { reset, undo: undoStanding(reset, now, null, null) };
    }
    const reach = await this.reach();
    return {
      reset,
      undo: undoStanding(
        reset,
        now,
        await this.chosenBackup(reach),
        reach.reason ?? UPDATER_UNREACHABLE_MESSAGE,
      ),
    };
  }

  async execute(): Promise<FreshStartOverview> {
    const today = defaultEntryDate(this.clock.now());
    const [reach, start, resets, lastWeight, todayWeightKg, lastReset] =
      await Promise.all([
        this.reach(),
        this.repository.load(),
        this.repository.listResets(),
        this.repository.latestRealWeightBefore(today),
        this.repository.realWeightOn(today),
        this.lastReset(),
      ]);
    return {
      today,
      available: reach.reachable,
      unavailableReason: reach.reason,
      trackingStartDate: start?.startDate ?? null,
      categoryStarts: categoryStarts(resets),
      lastWeight,
      todayWeightKg,
      missingWeightDays: missingDayCount(lastWeight, today),
      lastReset,
      scoreBuildUp: scoreBuildUp(start?.startDate ?? null, today),
    };
  }
}
