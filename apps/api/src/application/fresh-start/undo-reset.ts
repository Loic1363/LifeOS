import type { ClientDevice } from "../../domain/files/client-device.js";
import {
  undoStanding,
  withinUndoWindow,
  UNDO_EXPIRED_REASON,
} from "../../domain/fresh-start/undo-window.js";
import type { Clock } from "../clock.js";
import {
  UPDATER_NOT_CONFIGURED_MESSAGE,
  UPDATER_UNREACHABLE_MESSAGE,
  UpdatesError,
} from "../updates/updates-error.js";
import {
  type OperationRecord,
  type PasswordCheck,
  type UpdaterClient,
  UpdaterRefusedError,
  UpdaterUnavailableError,
} from "../updates/updates-ports.js";
import type { FreshStartRepository } from "./fresh-start-repository.js";
import type { MaintenanceGate } from "./maintenance-gate.js";
import { UNDO_LABEL, busyWith } from "./reset-statistics.js";

export const NO_RESET_TO_UNDO_MESSAGE = "There is no fresh start to undo.";
export const UNDO_NOT_POSSIBLE_MESSAGE = "This fresh start cannot be undone.";

function refusedByUpdater(error: unknown): never {
  if (error instanceof UpdaterRefusedError) {
    throw new UpdatesError(
      error.code === "busy" ? "update_in_progress" : "reset_refused",
      error.message,
    );
  }
  if (error instanceof UpdaterUnavailableError) {
    throw new UpdatesError("updater_unavailable", UPDATER_UNREACHABLE_MESSAGE);
  }
  throw error;
}

async function asked<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    return refusedByUpdater(error);
  }
}

export class UndoReset {
  constructor(
    private readonly repository: FreshStartRepository,
    private readonly updater: UpdaterClient,
    private readonly passwords: PasswordCheck,
    private readonly gate: MaintenanceGate,
    private readonly clock: Clock,
  ) {}

  async execute(
    device: ClientDevice,
    password: string,
  ): Promise<OperationRecord> {
    if (!this.updater.configured) {
      throw new UpdatesError(
        "updater_unavailable",
        UPDATER_NOT_CONFIGURED_MESSAGE,
      );
    }
    await this.passwords.confirm(device, password);
    return this.gate.exclusively(UNDO_LABEL, busyWith, () => this.restore());
  }

  private async restore(): Promise<OperationRecord> {
    const reset = await this.repository.latestReset();
    if (reset === null) {
      throw new UpdatesError("reset_refused", NO_RESET_TO_UNDO_MESSAGE);
    }
    const now = this.clock.now();
    if (!withinUndoWindow(reset.performedAt, now)) {
      throw new UpdatesError("reset_refused", UNDO_EXPIRED_REASON);
    }
    const plan = await asked(() => this.updater.resetUndoPlan());
    const standing = undoStanding(
      reset,
      now,
      {
        name: plan.backup?.name ?? null,
        refusal: plan.refusal?.message ?? null,
      },
      null,
    );
    if (standing.state !== "available") {
      throw new UpdatesError(
        plan.refusal?.code === "busy" ? "update_in_progress" : "reset_refused",
        standing.reason ?? UNDO_NOT_POSSIBLE_MESSAGE,
      );
    }
    return asked(() => this.updater.undoReset());
  }
}
