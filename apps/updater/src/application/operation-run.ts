import {
  type FailureCode,
  type OperationStepKey,
  hasUpdater,
} from "@lifeos/contracts";
import type { DefinitionSlot } from "../domain/docker-commands.ts";
import {
  HEALTH_LIMIT_MS,
  HEALTH_POLL_MS,
  type HealthObservation,
  type StoppedPolls,
  healthVerdict,
  notHealthyReason,
  timeoutReason,
} from "../domain/health-verdict.ts";
import {
  type Leftovers,
  type ObservedService,
  leftoversOf,
  onlyStartedAgain,
  startedAgain,
} from "../domain/leftovers.ts";
import {
  type StoredOperation,
  finishedAs,
  hasStep,
  retryingSteps,
  rollbackSteps,
  skipWaitingSteps,
  stepEnded,
  stepStarted,
  withFailure,
  withOperation,
  withProgress,
  withSteps,
} from "../domain/operation-record.ts";
import type { StackManifest } from "../domain/stack-manifest.ts";
import { rollbackNeedsRestore } from "../domain/update-plan.ts";
import {
  type DefinitionFacts,
  StackFailure,
  type UpdaterDependencies,
} from "./ports.ts";

export const HANDOVER_WAIT_MS = 5 * 60 * 1000;
export const UPDATER_HEALTH_LIMIT_MS = 3 * 60 * 1000;

export type UpdaterPlacement = "service" | "command-line";

type FinalState = "succeeded" | "not-applied" | "rolled-back" | "failed";

export function runnableServices(facts: DefinitionFacts): string[] {
  return facts.services
    .filter(
      (service) =>
        service.profiles.length === 0 &&
        service.name !== facts.manifest.updaterService,
    )
    .map((service) => service.name);
}

export function pulledServices(facts: DefinitionFacts): string[] {
  return facts.services
    .filter((service) => service.profiles.length === 0)
    .map((service) => service.name);
}

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

const FALLBACK_FAILURES: Readonly<
  Partial<Record<OperationStepKey, FailureCode>>
> = {
  download: "pull-failed",
  "back-up": "backup-failed",
  "restore-backup": "restore-failed",
  "install-definition": "definition-invalid",
  "check-health": "unhealthy",
  "update-updater": "handover-failed",
};

export class StepFailed extends Error {
  readonly step: OperationStepKey;
  readonly failure: FailureCode;
  readonly output: string;

  constructor(
    step: OperationStepKey,
    failure: FailureCode,
    message: string,
    output = "",
  ) {
    super(message);
    this.name = "StepFailed";
    this.step = step;
    this.failure = failure;
    this.output = output;
  }
}

interface Restart {
  readonly leftovers: Leftovers;
  started: ReadonlySet<string>;
}

interface Seen {
  readonly services: readonly ObservedService[];
  readonly apiVersion: string | null;
}

interface HealthWatch {
  readonly manifest: StackManifest;
  readonly version: string;
  readonly deadline: number;
  readonly step: OperationStepKey;
  readonly stopWhen: (() => boolean) | null;
  readonly restart: Restart | null;
}

export class OperationRun {
  private stored: StoredOperation;
  private readonly dependencies: UpdaterDependencies;
  private readonly placement: UpdaterPlacement;

  constructor(
    dependencies: UpdaterDependencies,
    stored: StoredOperation,
    placement: UpdaterPlacement,
  ) {
    this.dependencies = dependencies;
    this.stored = stored;
    this.placement = placement;
  }

  get record(): StoredOperation {
    return this.stored;
  }

  private now(): Date {
    return this.dependencies.clock.now();
  }

  private async keep(next: StoredOperation): Promise<void> {
    this.stored = next;
    await this.dependencies.store.save(next);
  }

  private async step<T>(
    key: OperationStepKey,
    work: () => Promise<T>,
  ): Promise<T> {
    await this.keep(stepStarted(this.stored, key, this.now()));
    try {
      const result = await work();
      await this.keep(stepEnded(this.stored, key, "done", this.now()));
      return result;
    } catch (error) {
      await this.keep(stepEnded(this.stored, key, "failed", this.now()));
      if (error instanceof StepFailed) {
        throw error;
      }
      throw new StepFailed(
        key,
        error instanceof StackFailure
          ? error.failure
          : (FALLBACK_FAILURES[key] ?? "apply-failed"),
        messageOf(error),
        error instanceof StackFailure ? error.output : "",
      );
    }
  }

  private async skip(key: OperationStepKey): Promise<void> {
    await this.keep(stepEnded(this.stored, key, "skipped", this.now()));
  }

  private toolsSlotOf(version: string): DefinitionSlot {
    return hasUpdater(version) ? "current" : "incoming";
  }

  async execute(): Promise<StoredOperation> {
    const { stack } = this.dependencies;
    const { fromVersion, toVersion } = this.stored.operation;
    try {
      const current = await stack.readDefinition("current");
      const incoming = await this.step("download", async () => {
        if (!(await stack.updaterImagePresent(toVersion))) {
          await stack.pullUpdaterImage(toVersion);
        }
        await stack.extractDefinition(toVersion);
        const facts = await stack.readDefinition("incoming");
        await stack.pullServices("incoming", pulledServices(facts));
        return facts;
      });
      const toolsSlot = this.toolsSlotOf(fromVersion);
      const tools = (toolsSlot === "current" ? current : incoming).manifest
        .toolsService;
      await this.step("back-up", async () => {
        const levelBefore = await stack.migrationLevel(toolsSlot, tools);
        const backup = await stack.preUpdateBackup(
          toolsSlot,
          tools,
          fromVersion,
          toVersion,
        );
        await this.keep(
          withOperation(withProgress(this.stored, { levelBefore }), {
            backup,
          }),
        );
      });
      const planned = this.stored.progress.plannedRestore;
      if (planned !== null) {
        await this.step("stop", async () => {
          await this.keep(withProgress(this.stored, { servicesStopped: true }));
          await stack.stop("current", current.manifest.stoppedForRestore);
        });
        await this.step("restore-backup", async () => {
          const outcome = await stack.restoreBackup(
            toolsSlot,
            tools,
            planned.name,
          );
          await this.keep(
            withOperation(
              withProgress(this.stored, {
                replacedDatabase: outcome.replacedDatabase,
              }),
              { restored: planned },
            ),
          );
        });
      }
      await this.step("install-definition", async () => {
        await stack.promoteIncoming();
        await this.keep(withProgress(this.stored, { definitionSwapped: true }));
      });
      await this.startAndCheck(incoming, toVersion, "start", "check-health");
      return await this.finishForward(incoming);
    } catch (error) {
      return this.recoverFrom(error);
    }
  }

  private async startAndCheck(
    facts: DefinitionFacts,
    version: string,
    startStep: OperationStepKey,
    healthStep: OperationStepKey,
  ): Promise<void> {
    const deadline = this.now().getTime() + HEALTH_LIMIT_MS;
    await this.step(startStep, async () => {
      const restart: Restart = {
        leftovers: leftoversOf((await this.observe()).services),
        started: new Set(),
      };
      const controller = new AbortController();
      let ended = false;
      let upError: unknown = null;
      const up = this.dependencies.stack
        .up("current", runnableServices(facts), controller.signal)
        .catch((error: unknown) => {
          upError = error;
        })
        .finally(() => {
          ended = true;
        });
      try {
        await this.watchHealth({
          manifest: facts.manifest,
          version,
          deadline,
          step: startStep,
          stopWhen: () => ended,
          restart,
        });
      } catch (error) {
        controller.abort();
        await up;
        throw error;
      }
      await up;
      if (upError !== null) {
        throw await this.preciseFailure(
          facts.manifest,
          version,
          startStep,
          upError,
          restart,
        );
      }
    });
    await this.step(healthStep, () =>
      this.watchHealth({
        manifest: facts.manifest,
        version,
        deadline,
        step: healthStep,
        stopWhen: null,
        restart: null,
      }),
    );
  }

  private async preciseFailure(
    manifest: StackManifest,
    version: string,
    step: OperationStepKey,
    error: unknown,
    restart: Restart,
  ): Promise<StepFailed> {
    const observation = await this.observe();
    const output = error instanceof StackFailure ? error.output : "";
    const verdict = healthVerdict(
      manifest,
      version,
      this.judgedSince(restart, observation),
      {},
    );
    if (verdict.kind === "failed") {
      return new StepFailed(step, verdict.failure, verdict.reason, output);
    }
    const notHealthy = notHealthyReason(manifest, observation);
    if (notHealthy !== null) {
      return new StepFailed(
        step,
        "unhealthy",
        notHealthy,
        [messageOf(error), output].filter((text) => text !== "").join("\n"),
      );
    }
    return new StepFailed(
      step,
      error instanceof StackFailure ? error.failure : "apply-failed",
      messageOf(error),
      error instanceof StackFailure ? error.output : "",
    );
  }

  private async observe(): Promise<Seen> {
    const [services, apiVersion] = await Promise.all([
      this.dependencies.stack
        .services("current")
        .catch((): ObservedService[] => []),
      this.dependencies.apiHealth.version().catch(() => null),
    ]);
    return { services, apiVersion };
  }

  private judgedSince(restart: Restart | null, seen: Seen): HealthObservation {
    if (restart === null) {
      return seen;
    }
    restart.started = startedAgain(
      restart.leftovers,
      seen.services,
      restart.started,
    );
    return {
      services: onlyStartedAgain(seen.services, restart.started),
      apiVersion: seen.apiVersion,
    };
  }

  private async watchHealth(watch: HealthWatch): Promise<void> {
    let stoppedPolls: StoppedPolls = {};
    while (!(watch.stopWhen?.() ?? false)) {
      const observation = await this.observe();
      const verdict = healthVerdict(
        watch.manifest,
        watch.version,
        this.judgedSince(watch.restart, observation),
        stoppedPolls,
      );
      if (verdict.kind === "healthy") {
        return;
      }
      if (verdict.kind === "failed") {
        throw new StepFailed(watch.step, verdict.failure, verdict.reason);
      }
      stoppedPolls = verdict.stoppedPolls;
      if (this.now().getTime() >= watch.deadline) {
        throw new StepFailed(
          watch.step,
          "health-timeout",
          timeoutReason(watch.manifest, watch.version, observation),
        );
      }
      await this.dependencies.sleep(HEALTH_POLL_MS);
    }
  }

  private async finishForward(
    incoming: DefinitionFacts,
  ): Promise<StoredOperation> {
    const replaced = this.stored.progress.replacedDatabase;
    if (hasStep(this.stored, "drop-replaced-database")) {
      if (replaced === null) {
        await this.skip("drop-replaced-database");
      } else {
        await this.step("drop-replaced-database", () =>
          this.dependencies.stack.dropReplacedDatabase(
            "current",
            incoming.manifest.toolsService,
            replaced,
          ),
        );
      }
    }
    await this.keep(
      withOperation(this.stored, {
        runningVersion: this.stored.operation.toVersion,
      }),
    );
    return this.placement === "command-line"
      ? this.startFirstUpdater(incoming)
      : this.handOver(incoming);
  }

  private async startFirstUpdater(
    incoming: DefinitionFacts,
  ): Promise<StoredOperation> {
    const updater = incoming.manifest.updaterService;
    const { toVersion } = this.stored.operation;
    await this.finish(
      "succeeded",
      toVersion,
      stepStarted(this.stored, "update-updater", this.now()),
    );
    try {
      await this.dependencies.stack.upUpdater("current", updater);
      await this.waitForUpdater(updater);
      this.stored = stepEnded(
        this.stored,
        "update-updater",
        "done",
        this.now(),
      );
    } catch (error) {
      this.stored = withFailure(
        stepEnded(this.stored, "update-updater", "failed", this.now()),
        "handover-failed",
        `Version ${toVersion} runs, but its updater did not start: ${messageOf(error)}`,
      );
    }
    return this.finish("succeeded", toVersion);
  }

  async waitForUpdater(updater: string): Promise<void> {
    const deadline = this.now().getTime() + UPDATER_HEALTH_LIMIT_MS;
    for (;;) {
      const services = await this.dependencies.stack
        .services("current")
        .catch(() => []);
      const service = services.find(
        (candidate) => candidate.service === updater,
      );
      if (service?.state === "running" && service.health === "healthy") {
        return;
      }
      if (this.now().getTime() >= deadline) {
        throw new Error(
          `The updater was not healthy within ${String(UPDATER_HEALTH_LIMIT_MS / 60000)} minutes (${service?.state ?? "not found"}).`,
        );
      }
      await this.dependencies.sleep(HEALTH_POLL_MS);
    }
  }

  private async handOver(incoming: DefinitionFacts): Promise<StoredOperation> {
    const { stack, store } = this.dependencies;
    await store.clearHandoverResult();
    await this.keep(
      withProgress(stepStarted(this.stored, "update-updater", this.now()), {
        handoverStarted: true,
        expectedUpdaterVersion: this.stored.operation.toVersion,
      }),
    );
    try {
      await stack.startHandover(
        "current",
        incoming.manifest.updaterService,
        this.stored.operation.id,
      );
    } catch (error) {
      return this.endHandover({ ok: false, reason: messageOf(error) });
    }
    return this.awaitHandover();
  }

  async awaitHandover(): Promise<StoredOperation> {
    const { store } = this.dependencies;
    const deadline = this.now().getTime() + HANDOVER_WAIT_MS;
    while (this.now().getTime() < deadline) {
      const result = await store.handoverResult();
      if (result?.operationId === this.stored.operation.id) {
        return this.endHandover(result);
      }
      await this.dependencies.sleep(HEALTH_POLL_MS);
    }
    return this.endHandover({
      ok:
        this.stored.progress.expectedUpdaterVersion ===
        this.dependencies.updaterVersion,
      reason: "The helper that replaces the updater did not answer in time.",
    });
  }

  private async endHandover(result: {
    readonly ok: boolean;
    readonly reason: string | null;
  }): Promise<StoredOperation> {
    await this.dependencies.store.clearHandoverResult();
    const ended = stepEnded(
      this.stored,
      "update-updater",
      result.ok ? "done" : "failed",
      this.now(),
    );
    await this.keep(
      result.ok
        ? ended
        : withFailure(
            ended,
            "handover-failed",
            `Version ${this.stored.operation.toVersion} runs, but the updater stayed at its previous version: ${result.reason ?? "unknown reason"}`,
          ),
    );
    return this.finish("succeeded", this.stored.operation.toVersion);
  }

  private async finish(
    state: FinalState,
    runningVersion: string,
    stored: StoredOperation = this.stored,
  ): Promise<StoredOperation> {
    const finished = finishedAs(stored, state, runningVersion, this.now());
    this.stored = finished;
    await this.dependencies.store.finish(finished);
    return finished;
  }

  private async appendLog(text: string): Promise<void> {
    if (text.trim() === "") {
      return;
    }
    await this.dependencies.store.appendLog(this.stored.operation.id, text);
    if (!this.stored.operation.hasLog) {
      await this.keep(withOperation(this.stored, { hasLog: true }));
    }
  }

  private async collectLogs(): Promise<void> {
    const { stack } = this.dependencies;
    const facts = await stack.readDefinition("current").catch(() => null);
    if (facts === null) {
      return;
    }
    const services = [
      ...facts.manifest.completes,
      ...facts.manifest.healthChecked,
    ];
    const logs = await stack
      .logs("current", services)
      .catch(
        (error: unknown) => `The logs could not be read: ${messageOf(error)}`,
      );
    await this.appendLog(`Logs of ${services.join(", ")}:\n${logs}`);
  }

  async recoverFrom(error: unknown): Promise<StoredOperation> {
    const failed =
      error instanceof StepFailed
        ? error
        : new StepFailed("start", "apply-failed", messageOf(error));
    await this.appendLog(
      [`${failed.step}: ${failed.message}`, failed.output]
        .filter((line) => line.trim() !== "")
        .join("\n"),
    );
    await this.collectLogs();
    await this.keep(
      skipWaitingSteps(
        withFailure(this.stored, failed.failure, failed.message),
        this.now(),
      ),
    );
    const { definitionSwapped, servicesStopped } = this.stored.progress;
    if (!definitionSwapped && !servicesStopped) {
      return this.finish("not-applied", this.stored.operation.fromVersion);
    }
    try {
      return await this.rollBack();
    } catch (rollbackError) {
      await this.appendLog(`Rollback: ${messageOf(rollbackError)}`);
      await this.keep(
        withFailure(
          skipWaitingSteps(this.stored, this.now()),
          "rollback-failed",
          `${this.stored.operation.reason ?? ""} Going back to ${this.stored.operation.fromVersion} failed too: ${messageOf(rollbackError)}`.trim(),
        ),
      );
      return this.finish("failed", this.stored.operation.fromVersion);
    }
  }

  private async rollBack(): Promise<StoredOperation> {
    const { stack } = this.dependencies;
    const { fromVersion } = this.stored.operation;
    const swapped = this.stored.progress.definitionSwapped;
    if (swapped) {
      await this.keep(withSteps(this.stored, ["rollback-definition"]));
      await this.step("rollback-definition", async () => {
        await stack.putPreviousBack();
        await this.keep(
          withProgress(this.stored, { definitionSwapped: false }),
        );
      });
    }
    const previous = await stack.readDefinition("current");
    const toolsSlot = this.toolsSlotOf(fromVersion);
    const tools =
      toolsSlot === "current"
        ? previous.manifest.toolsService
        : (await stack.readDefinition(toolsSlot)).manifest.toolsService;
    const levelBefore = this.stored.progress.levelBefore;
    const backup = this.stored.operation.backup;
    const levelNow = await stack
      .migrationLevel(toolsSlot, tools)
      .catch(() => null);
    const restores =
      levelBefore !== null &&
      backup !== null &&
      rollbackNeedsRestore(
        levelBefore,
        levelNow,
        this.stored.operation.failure,
      );
    await this.keep(
      withSteps(
        this.stored,
        rollbackSteps({ definitionSwapped: false, restores }),
      ),
    );
    let replaced: string | null = null;
    if (restores) {
      await this.step("rollback-stop", () =>
        stack.stop("current", previous.manifest.stoppedForRestore),
      );
      replaced = await this.step("rollback-restore", async () => {
        const outcome = await stack.restoreBackup(
          toolsSlot,
          tools,
          backup.name,
        );
        await this.keep(withOperation(this.stored, { restored: backup }));
        return outcome.replacedDatabase;
      });
    }
    await this.startAndCheck(
      previous,
      fromVersion,
      "rollback-start",
      "rollback-health",
    );
    if (restores) {
      const name = replaced;
      if (name === null) {
        await this.skip("rollback-drop-replaced-database");
      } else {
        await this.step("rollback-drop-replaced-database", () =>
          stack.dropReplacedDatabase(toolsSlot, tools, name),
        );
      }
    }
    return this.finish(
      swapped || restores ? "rolled-back" : "not-applied",
      fromVersion,
    );
  }

  async executeRestore(): Promise<StoredOperation> {
    const { stack } = this.dependencies;
    const version = this.stored.operation.fromVersion;
    const planned = this.stored.progress.plannedRestore;
    try {
      const current = await stack.readDefinition("current");
      const tools = current.manifest.toolsService;
      if (planned === null) {
        throw new StepFailed(
          "restore-backup",
          "restore-failed",
          "No backup was chosen for this restore.",
        );
      }
      await this.step("stop", async () => {
        await this.keep(withProgress(this.stored, { servicesStopped: true }));
        await stack.stop("current", current.manifest.stoppedForRestore);
      });
      await this.step("restore-backup", async () => {
        const outcome = await stack.restoreBackup(
          "current",
          tools,
          planned.name,
        );
        await this.keep(
          withOperation(
            withProgress(this.stored, {
              replacedDatabase: outcome.replacedDatabase,
            }),
            { restored: planned },
          ),
        );
      });
      await this.startAndCheck(current, version, "start", "check-health");
      return await this.finishRestore(current);
    } catch (error) {
      return this.recoverRestore(error);
    }
  }

  private async finishRestore(
    current: DefinitionFacts,
  ): Promise<StoredOperation> {
    const replaced = this.stored.progress.replacedDatabase;
    if (replaced === null) {
      await this.skip("drop-replaced-database");
    } else {
      await this.step("drop-replaced-database", () =>
        this.dependencies.stack.dropReplacedDatabase(
          "current",
          current.manifest.toolsService,
          replaced,
        ),
      );
    }
    return this.finish("succeeded", this.stored.operation.fromVersion);
  }

  private async recoverRestore(error: unknown): Promise<StoredOperation> {
    const version = this.stored.operation.fromVersion;
    const failed =
      error instanceof StepFailed
        ? error
        : new StepFailed("restore-backup", "restore-failed", messageOf(error));
    await this.appendLog(
      [`${failed.step}: ${failed.message}`, failed.output]
        .filter((line) => line.trim() !== "")
        .join("\n"),
    );
    await this.collectLogs();
    await this.keep(
      skipWaitingSteps(
        withFailure(this.stored, failed.failure, failed.message),
        this.now(),
      ),
    );
    if (!this.stored.progress.servicesStopped) {
      return this.finish("not-applied", version);
    }
    if (this.stored.operation.restored !== null) {
      const kept = this.stored.progress.replacedDatabase;
      await this.keep(
        withFailure(
          this.stored,
          failed.failure,
          `The backup was restored, but LifeOS did not become healthy: ${failed.message}${kept === null ? "" : ` The data from before the restore is kept in the database ${kept}.`}`,
        ),
      );
      return this.finish("failed", version);
    }
    return this.startAgainUnchanged(version);
  }

  private async startAgainUnchanged(version: string): Promise<StoredOperation> {
    await this.keep(
      withSteps(
        this.stored,
        rollbackSteps({ definitionSwapped: false, restores: false }),
      ),
    );
    try {
      const current = await this.dependencies.stack.readDefinition("current");
      await this.startAndCheck(
        current,
        version,
        "rollback-start",
        "rollback-health",
      );
      return await this.finish("not-applied", version);
    } catch (startError) {
      await this.appendLog(`Start: ${messageOf(startError)}`);
      await this.keep(
        withFailure(
          skipWaitingSteps(this.stored, this.now()),
          "rollback-failed",
          `${this.stored.operation.reason ?? ""} Starting LifeOS again failed too: ${messageOf(startError)}`.trim(),
        ),
      );
      return this.finish("failed", version);
    }
  }

  async resumeRestoreAfterInterruption(): Promise<StoredOperation> {
    const reason =
      "The updater stopped during the restore, for example because the server or Docker restarted.";
    await this.appendLog(reason);
    if (this.stored.operation.restored === null) {
      return this.recoverRestore(
        new StepFailed("restore-backup", "interrupted", reason),
      );
    }
    await this.keep(
      retryingSteps(this.stored, ["start", "check-health"], this.now()),
    );
    try {
      const current = await this.dependencies.stack.readDefinition("current");
      await this.startAndCheck(
        current,
        this.stored.operation.fromVersion,
        "start",
        "check-health",
      );
      return await this.finishRestore(current);
    } catch (error) {
      return this.recoverRestore(error);
    }
  }

  async resumeAfterInterruption(): Promise<StoredOperation> {
    const reason =
      "The updater stopped during the operation, for example because the server or Docker restarted.";
    await this.appendLog(reason);
    if (!this.stored.progress.definitionSwapped) {
      return this.recoverFrom(new StepFailed("start", "interrupted", reason));
    }
    await this.keep(
      retryingSteps(this.stored, ["start", "check-health"], this.now()),
    );
    try {
      const facts = await this.dependencies.stack.readDefinition("current");
      await this.startAndCheck(
        facts,
        this.stored.operation.toVersion,
        "start",
        "check-health",
      );
      return await this.finishForward(facts);
    } catch (error) {
      return this.recoverFrom(error);
    }
  }
}
