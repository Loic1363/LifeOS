import {
  type InstallRequest,
  type Operation,
  type OperationTrigger,
  type PlanRefusal,
  type UpdatePlan,
  type UpdaterState,
  compareVersionTexts,
  hasUpdater,
} from "@lifeos/contracts";
import { newOperation, operationIdOf } from "../domain/operation-record.ts";
import { planUpdate } from "../domain/update-plan.ts";
import {
  OperationRun,
  type UpdaterPlacement,
  messageOf,
} from "./operation-run.ts";
import type { OperationDetailRecord, UpdaterDependencies } from "./ports.ts";

export class PlanRefused extends Error {
  readonly refusal: PlanRefusal;

  constructor(refusal: PlanRefusal) {
    super(refusal.message);
    this.name = "PlanRefused";
    this.refusal = refusal;
  }
}

export class PlanChanged extends Error {
  readonly plan: UpdatePlan;

  constructor(plan: UpdatePlan) {
    super(
      plan.restore === null
        ? "The installation no longer needs to restore a backup. Look at it again before confirming."
        : `The installation now restores the backup ${plan.restore.name}. Look at it again before confirming.`,
    );
    this.name = "PlanChanged";
    this.plan = plan;
  }
}

export type Log = (message: string) => void;

export class UpdaterService {
  private readonly dependencies: UpdaterDependencies;
  private readonly placement: UpdaterPlacement;
  private readonly log: Log;
  private claimed = false;
  private work: Promise<void> | null = null;

  constructor(
    dependencies: UpdaterDependencies,
    placement: UpdaterPlacement,
    log: Log,
  ) {
    this.dependencies = dependencies;
    this.placement = placement;
    this.log = log;
  }

  get settled(): Promise<void> {
    return this.work ?? Promise.resolve();
  }

  private async busy(): Promise<boolean> {
    return this.claimed || (await this.dependencies.store.current()) !== null;
  }

  async state(): Promise<UpdaterState> {
    const { stack, store, disk } = this.dependencies;
    const [installedVersion, current, history, services, dataDisk] =
      await Promise.all([
        stack.installedVersion(),
        store.current(),
        store.history(),
        stack.services("current").catch(() => []),
        disk.dataDisk().catch(() => null),
      ]);
    return {
      installedVersion,
      updaterVersion: this.dependencies.updaterVersion,
      operation: current?.operation ?? null,
      lastOperation: history[0] ?? null,
      services,
      dataDisk,
    };
  }

  async plan(version: string): Promise<UpdatePlan> {
    return this.planWith(version, await this.busy());
  }

  private async planWith(version: string, busy: boolean): Promise<UpdatePlan> {
    const { stack, backups, disk } = this.dependencies;
    const installedVersion = await stack.installedVersion();
    const downgrade =
      version !== installedVersion &&
      hasUpdater(version) &&
      compareVersionTexts(version, installedVersion) < 0;
    const [space, shelved, currentLevel] = await Promise.all([
      disk.dataDisk().catch(() => null),
      downgrade ? backups.list() : Promise.resolve([]),
      downgrade
        ? stack
            .readDefinition("current")
            .then((facts) =>
              stack.migrationLevel("current", facts.manifest.toolsService),
            )
            .catch(() => null)
        : Promise.resolve(null),
    ]);
    return planUpdate({
      installedVersion,
      version,
      busy,
      freeBytes: space?.freeBytes ?? null,
      backups: shelved,
      currentLevel,
    });
  }

  async history(): Promise<Operation[]> {
    return this.dependencies.store.history();
  }

  async detail(id: string): Promise<OperationDetailRecord | null> {
    const current = await this.dependencies.store.current();
    if (current?.operation.id === id) {
      return (
        (await this.dependencies.store.find(id)) ?? {
          operation: current.operation,
          log: null,
        }
      );
    }
    return this.dependencies.store.find(id);
  }

  private async start(
    version: string,
    trigger: OperationTrigger,
    acceptedRestore: string | null,
  ): Promise<OperationRun> {
    if (this.claimed) {
      throw new PlanRefused({
        code: "busy",
        message:
          "Another update or rollback is in progress. Wait for it to end.",
      });
    }
    this.claimed = true;
    try {
      const plan = await this.planWith(
        version,
        (await this.dependencies.store.current()) !== null,
      );
      if (plan.refusal !== null) {
        throw new PlanRefused(plan.refusal);
      }
      if ((plan.restore?.name ?? null) !== acceptedRestore) {
        throw new PlanChanged(plan);
      }
      const now = this.dependencies.clock.now();
      const stored = newOperation({
        id: operationIdOf(now, this.dependencies.random.next()),
        trigger,
        plan,
        now,
      });
      await this.dependencies.store.save(stored);
      return new OperationRun(this.dependencies, stored, this.placement);
    } catch (error) {
      this.claimed = false;
      throw error;
    }
  }

  private background(task: () => Promise<unknown>, label: string): void {
    this.claimed = true;
    this.work = task()
      .then(
        () => undefined,
        (error: unknown) => {
          this.log(`${label} stopped: ${messageOf(error)}`);
        },
      )
      .finally(() => {
        this.claimed = false;
        this.work = null;
      });
  }

  async install(request: InstallRequest): Promise<Operation> {
    const run = await this.start(
      request.version,
      request.trigger,
      request.acceptedRestore,
    );
    this.log(
      `Installing version ${run.record.operation.toVersion} over ${run.record.operation.fromVersion} (${request.trigger}).`,
    );
    this.background(async () => {
      const finished = await run.execute();
      this.log(
        `Operation ${finished.operation.id} ended: ${finished.operation.state}${finished.operation.reason === null ? "" : ` (${finished.operation.reason})`}.`,
      );
    }, "The operation");
    return run.record.operation;
  }

  async installFromCommandLine(
    version: string,
    acceptedRestore: string | null,
  ): Promise<Operation> {
    const run = await this.start(version, "command-line", acceptedRestore);
    try {
      return (await run.execute()).operation;
    } finally {
      this.claimed = false;
    }
  }

  async recover(): Promise<void> {
    const stored = await this.dependencies.store.current();
    if (stored === null) {
      return;
    }
    const run = new OperationRun(this.dependencies, stored, this.placement);
    this.log(`Resuming the operation ${stored.operation.id}.`);
    this.background(
      () =>
        stored.progress.handoverStarted
          ? run.awaitHandover()
          : run.resumeAfterInterruption(),
      "The resumed operation",
    );
  }

  async handover(operationId: string): Promise<boolean> {
    const { stack, store } = this.dependencies;
    const stored = await store.current();
    if (
      stored?.operation.id !== operationId ||
      !stored.progress.handoverStarted
    ) {
      this.log(`There is no handover to do for ${operationId}.`);
      return false;
    }
    const run = new OperationRun(this.dependencies, stored, this.placement);
    const facts = await stack.readDefinition("current");
    const updater = facts.manifest.updaterService;
    try {
      await stack.upUpdater("current", updater);
      await run.waitForUpdater(updater);
      await store.writeHandoverResult({ operationId, ok: true, reason: null });
      this.log(`The updater of version ${facts.version} is running.`);
      return true;
    } catch (error) {
      const reason = messageOf(error);
      this.log(
        `The new updater did not become healthy (${reason}); starting the previous one again.`,
      );
      await store.writeHandoverResult({ operationId, ok: false, reason });
      await stack.upUpdater("previous", updater);
      return false;
    }
  }
}
