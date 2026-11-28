import { readFile } from "node:fs/promises";
import {
  operationDetailSchema,
  operationHistorySchema,
  operationSchema,
  preResetBackupSchema,
  resetUndoPlanSchema,
  updatePlanSchema,
  updaterStateSchema,
} from "@lifeos/contracts";
import {
  type BackupReferenceRecord,
  type InstallTrigger,
  type OperationDetailRecord,
  type OperationRecord,
  type ResetUndoPlanRecord,
  type UpdatePlanRecord,
  type UpdaterClient,
  UpdaterRefusedError,
  type UpdaterStateRecord,
  UpdaterUnavailableError,
} from "../../application/updates/updates-ports.js";

export const READ_TIMEOUT_MS = 10_000;
export const PLAN_TIMEOUT_MS = 120_000;
export const BACKUP_TIMEOUT_MS = 600_000;

const UPDATER_TOO_OLD_MESSAGE =
  "The updater of this installation is older than LifeOS and does not know the fresh start. Install the current version again so that it updates the updater.";

interface RefusalBody {
  readonly error?: {
    readonly code?: unknown;
    readonly message?: unknown;
    readonly refusal?: { readonly code?: unknown };
  };
}

export function refusalOf(body: unknown): { code: string; message: string } {
  const error = (
    typeof body === "object" && body !== null ? (body as RefusalBody) : {}
  ).error;
  const refusalCode = error?.refusal?.code;
  return {
    code:
      typeof refusalCode === "string"
        ? refusalCode
        : typeof error?.code === "string"
          ? error.code
          : "refused",
    message:
      typeof error?.message === "string"
        ? error.message
        : "The updater refused the request.",
  };
}

export type Fetch = typeof fetch;

export class HttpUpdaterClient implements UpdaterClient {
  readonly configured: boolean;

  constructor(
    private readonly url: string | null,
    private readonly secretFile: string | null,
    private readonly fetcher: Fetch = fetch,
  ) {
    this.configured = url !== null && secretFile !== null;
  }

  private async secret(): Promise<string> {
    if (this.secretFile === null) {
      throw new UpdaterUnavailableError("No updater secret is configured.");
    }
    try {
      return (await readFile(this.secretFile, "utf8")).trim();
    } catch {
      throw new UpdaterUnavailableError(
        `The updater secret ${this.secretFile} cannot be read.`,
      );
    }
  }

  private async call(
    path: string,
    init: {
      method?: string;
      body?: unknown;
      timeoutMs?: number;
      newerAction?: boolean;
    } = {},
  ): Promise<{ status: number; body: unknown }> {
    if (this.url === null) {
      throw new UpdaterUnavailableError("No updater is configured.");
    }
    const secret = await this.secret();
    let response: Response;
    try {
      response = await this.fetcher(`${this.url}${path}`, {
        method: init.method ?? "GET",
        headers: {
          authorization: `Bearer ${secret}`,
          "content-type": "application/json",
        },
        ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
        signal: AbortSignal.timeout(init.timeoutMs ?? READ_TIMEOUT_MS),
      });
    } catch {
      throw new UpdaterUnavailableError("The updater does not answer.");
    }
    const body: unknown = await response.json().catch(() => null);
    if (response.status === 401 || response.status === 403) {
      throw new UpdaterUnavailableError(
        "The updater refused the API: the secret of the two does not match.",
      );
    }
    if (response.status === 409) {
      const refused = refusalOf(body);
      throw new UpdaterRefusedError(refused.code, refused.message);
    }
    if (
      (response.status === 404 || response.status === 405) &&
      init.newerAction === true
    ) {
      throw new UpdaterRefusedError("updater-too-old", UPDATER_TOO_OLD_MESSAGE);
    }
    if (response.status >= 500) {
      throw new UpdaterUnavailableError(
        `The updater failed (status ${String(response.status)}).`,
      );
    }
    return { status: response.status, body };
  }

  async state(): Promise<UpdaterStateRecord> {
    return updaterStateSchema.parse((await this.call("/state")).body);
  }

  async plan(version: string): Promise<UpdatePlanRecord> {
    return updatePlanSchema.parse(
      (
        await this.call(`/plan?version=${encodeURIComponent(version)}`, {
          timeoutMs: PLAN_TIMEOUT_MS,
        })
      ).body,
    );
  }

  async install(
    version: string,
    trigger: InstallTrigger,
    acceptedRestore: string | null,
  ): Promise<OperationRecord> {
    const answer = await this.call("/operations", {
      method: "POST",
      body: { version, trigger, acceptedRestore },
      timeoutMs: PLAN_TIMEOUT_MS,
    });
    if (answer.status !== 202) {
      throw new UpdaterRefusedError(
        "refused",
        "The updater did not start the installation.",
      );
    }
    return operationSchema.parse(answer.body);
  }

  async history(): Promise<readonly OperationRecord[]> {
    return operationHistorySchema.parse((await this.call("/operations")).body)
      .operations;
  }

  async detail(id: string): Promise<OperationDetailRecord | null> {
    const answer = await this.call(`/operations/${encodeURIComponent(id)}`);
    return answer.status === 404
      ? null
      : operationDetailSchema.parse(answer.body);
  }

  async takePreResetBackup(): Promise<BackupReferenceRecord> {
    const answer = await this.call("/pre-reset-backups", {
      method: "POST",
      body: {},
      timeoutMs: BACKUP_TIMEOUT_MS,
      newerAction: true,
    });
    if (answer.status !== 201) {
      throw new UpdaterRefusedError(
        "refused",
        "The updater did not take the backup.",
      );
    }
    return preResetBackupSchema.parse(answer.body).backup;
  }

  async resetUndoPlan(): Promise<ResetUndoPlanRecord> {
    return resetUndoPlanSchema.parse(
      (await this.call("/reset-undo", { newerAction: true })).body,
    );
  }

  async undoReset(): Promise<OperationRecord> {
    const answer = await this.call("/reset-undo", {
      method: "POST",
      body: {},
      timeoutMs: PLAN_TIMEOUT_MS,
      newerAction: true,
    });
    if (answer.status !== 202) {
      throw new UpdaterRefusedError(
        "refused",
        "The updater did not start the restore.",
      );
    }
    return operationSchema.parse(answer.body);
  }
}
