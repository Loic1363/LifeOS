import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import { validateWeightKg } from "../../domain/day/day-fields.js";
import type { ClientDevice } from "../../domain/files/client-device.js";
import type { FreshStartRecord } from "../../domain/fresh-start/fresh-start-record.js";
import type { ResetCategory } from "../../domain/fresh-start/reset-categories.js";
import { completeWeights } from "../../domain/weight/weight-completion.js";
import type { Clock } from "../clock.js";
import { InvalidInputError } from "../invalid-input-error.js";
import { UpdatesError } from "../updates/updates-error.js";
import {
  type PasswordCheck,
  type UpdaterClient,
  UpdaterRefusedError,
  UpdaterUnavailableError,
} from "../updates/updates-ports.js";
import type { FreshStartRepository } from "./fresh-start-repository.js";
import type { MaintenanceGate } from "./maintenance-gate.js";

export const RESET_NEEDS_UPDATER_MESSAGE =
  "A fresh start needs the updater, which takes the backup first. This LifeOS runs without it, so nothing was reset.";
export const RESET_UPDATER_SILENT_MESSAGE =
  "The updater does not answer, so the backup could not be taken and nothing was reset. System status says what to do.";
export const RESET_DURING_UPDATE_MESSAGE =
  "An update or a rollback is in progress. Wait for it to end, then start again: nothing was reset.";
export const RESET_LABEL = "a fresh start";
export const UNDO_LABEL = "the undo of a fresh start";

export interface ResetRequest {
  readonly categories: readonly ResetCategory[];
  readonly todayWeightKg: number;
  readonly password: string;
}

export interface EngineHold {
  exclusively<T>(work: () => Promise<T>): Promise<T>;
}

export function busyWith(holder: string): UpdatesError {
  return new UpdatesError(
    "update_in_progress",
    `LifeOS is busy with ${holder}. Wait for it to end.`,
  );
}

export function backupRefusal(error: unknown): never {
  if (error instanceof UpdaterRefusedError) {
    throw new UpdatesError(
      error.code === "busy" ? "update_in_progress" : "reset_refused",
      error.code === "busy"
        ? RESET_DURING_UPDATE_MESSAGE
        : `${error.message} Nothing was reset.`,
    );
  }
  if (error instanceof UpdaterUnavailableError) {
    throw new UpdatesError("updater_unavailable", RESET_UPDATER_SILENT_MESSAGE);
  }
  throw error;
}

async function askedForReset<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    return backupRefusal(error);
  }
}

export class ResetStatistics {
  constructor(
    private readonly repository: FreshStartRepository,
    private readonly updater: UpdaterClient,
    private readonly passwords: PasswordCheck,
    private readonly gate: MaintenanceGate,
    private readonly engine: EngineHold,
    private readonly clock: Clock,
  ) {}

  async execute(
    device: ClientDevice,
    request: ResetRequest,
  ): Promise<FreshStartRecord> {
    if (!this.updater.configured) {
      throw new UpdatesError(
        "updater_unavailable",
        RESET_NEEDS_UPDATER_MESSAGE,
      );
    }
    await this.passwords.confirm(device, request.password);
    const weight = validateWeightKg(request.todayWeightKg, ["todayWeightKg"]);
    if (!weight.ok) {
      throw new InvalidInputError(weight.issues);
    }
    return this.gate.exclusively(RESET_LABEL, busyWith, () =>
      this.engine.exclusively(() => this.backUpThenReset(request)),
    );
  }

  private async backUpThenReset(
    request: ResetRequest,
  ): Promise<FreshStartRecord> {
    const state = await askedForReset(() => this.updater.state());
    if (state.operation !== null) {
      throw new UpdatesError("update_in_progress", RESET_DURING_UPDATE_MESSAGE);
    }
    const backup = await askedForReset(() => this.updater.takePreResetBackup());
    const performedAt = this.clock.now();
    const startDate = defaultEntryDate(performedAt);
    const completion = completeWeights(
      await this.repository.latestRealWeightBefore(startDate),
      { date: startDate, weightKg: request.todayWeightKg },
    );
    return this.repository.reset({
      performedAt,
      startDate,
      categories: request.categories,
      todayWeightKg: request.todayWeightKg,
      estimates: completion.estimates,
      backup: { name: backup.name, createdAt: new Date(backup.createdAt) },
    });
  }
}
