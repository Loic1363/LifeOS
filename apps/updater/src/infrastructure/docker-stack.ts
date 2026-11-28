import { existsSync } from "node:fs";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import {
  type BackupReference,
  backupReferenceSchema,
  parseSemanticVersion,
} from "@lifeos/contracts";
import { z } from "zod";
import {
  type DockerArguments,
  type DockerScope,
  type DefinitionSlot,
  dockerCommands,
  slotFolder,
} from "../domain/docker-commands.ts";
import {
  PULL_LIMIT_MS,
  HEALTH_LIMIT_MS,
  REGISTRY_TOKEN_RENEWAL,
  pullFailureOf,
} from "../domain/health-verdict.ts";
import { imageRefusal, lifeosImage } from "../domain/images.ts";
import type { ObservedService } from "../domain/leftovers.ts";
import {
  COMPOSE_FILE,
  MANIFEST_FILE,
  MANIFEST_OF_VERSIONS_WITHOUT_ONE,
  VERSION_FILE,
  servicesMissingFrom,
  stackManifestSchema,
  versionFileText,
  versionOfVersionFile,
} from "../domain/stack-manifest.ts";
import type { MigrationLevel } from "../domain/update-plan.ts";
import {
  type DefinitionFacts,
  type RestoreOutcome,
  type Stack,
  StackFailure,
} from "../application/ports.ts";
import {
  DockerCommandFailed,
  type DockerOutput,
  type DockerProcess,
} from "./docker-runner.ts";

const SHORT_MS = 60 * 1000;
const STOP_MS = 3 * 60 * 1000;
const TOOLS_MS = 30 * 60 * 1000;
const UPDATER_UP_MS = 5 * 60 * 1000;

const composeConfigSchema = z.object({
  services: z.record(
    z.string(),
    z.object({
      image: z.string().optional(),
      profiles: z.array(z.string()).optional(),
    }),
  ),
});

const psEntrySchema = z.object({
  ID: z.string().optional(),
  Service: z.string(),
  State: z.string(),
  Health: z.string().optional(),
  ExitCode: z.number().optional(),
});

const migrationLevelSchema = z.object({
  latest: z.string().nullable(),
  applied: z.number().int().nonnegative(),
});

const backupResultSchema = z.object({ backup: backupReferenceSchema });

const restoreResultSchema = z.object({
  replaced: z
    .object({ name: z.string(), fate: z.enum(["kept", "dropped"]) })
    .nullable(),
});

function lastJsonLine(text: string): unknown {
  const line = text
    .trim()
    .split("\n")
    .map((candidate) => candidate.trim())
    .filter((candidate) => candidate.startsWith("{"))
    .at(-1);
  if (line === undefined) {
    throw new Error("The command gave no result.");
  }
  return JSON.parse(line) as unknown;
}

export function servicesOfPs(text: string): ObservedService[] {
  const trimmed = text.trim();
  if (trimmed === "") {
    return [];
  }
  const raw: unknown[] = trimmed.startsWith("[")
    ? (JSON.parse(trimmed) as unknown[])
    : trimmed.split("\n").map((line) => JSON.parse(line) as unknown);
  return raw.map((entry) => {
    const parsed = psEntrySchema.parse(entry);
    const health = parsed.Health ?? "";
    return {
      containerId: parsed.ID ?? null,
      service: parsed.Service,
      state: parsed.State,
      health:
        health === "healthy" || health === "unhealthy" || health === "starting"
          ? health
          : "none",
      exitCode: parsed.State === "exited" ? (parsed.ExitCode ?? null) : null,
    };
  });
}

function outputOf(error: unknown): string {
  return error instanceof DockerCommandFailed
    ? [error.stdout, error.stderr]
        .filter((text) => text.trim() !== "")
        .join("\n")
    : "";
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export class DockerStack implements Stack {
  private readonly scope: DockerScope;
  private readonly docker: DockerProcess;

  constructor(scope: DockerScope, docker: DockerProcess) {
    this.scope = scope;
    this.docker = docker;
  }

  private folder(slot: DefinitionSlot): string {
    return slotFolder(this.scope.dataDir, slot);
  }

  private async run(
    args: DockerArguments,
    timeoutMs: number,
    signal?: AbortSignal,
  ): Promise<DockerOutput> {
    return this.docker.run(args, {
      timeoutMs,
      ...(signal === undefined ? {} : { signal }),
    });
  }

  private async versionOf(slot: DefinitionSlot): Promise<string> {
    const text = await readFile(`${this.folder(slot)}/${VERSION_FILE}`, "utf8");
    const version = versionOfVersionFile(text);
    if (version === null || parseSemanticVersion(version) === null) {
      throw new StackFailure(
        "definition-invalid",
        `${this.folder(slot)}/${VERSION_FILE} does not name a version.`,
      );
    }
    return version;
  }

  installedVersion(): Promise<string> {
    return this.versionOf("current");
  }

  async updaterImagePresent(version: string): Promise<boolean> {
    try {
      await this.run(
        dockerCommands.imageId(
          lifeosImage(this.scope.registry, "updater", version),
        ),
        SHORT_MS,
      );
      return true;
    } catch (error) {
      if (error instanceof DockerCommandFailed) {
        return false;
      }
      throw error;
    }
  }

  private pullFailure(error: unknown, what: string): StackFailure {
    const output = outputOf(error);
    const failure = pullFailureOf(`${messageOf(error)}\n${output}`);
    return new StackFailure(
      failure,
      failure === "pull-unauthorized"
        ? REGISTRY_TOKEN_RENEWAL
        : `The download of ${what} failed: ${messageOf(error)}`,
      output,
    );
  }

  async pullUpdaterImage(version: string): Promise<void> {
    const image = lifeosImage(this.scope.registry, "updater", version);
    try {
      await this.run(dockerCommands.pullImage(image), PULL_LIMIT_MS);
    } catch (error) {
      throw this.pullFailure(error, image);
    }
  }

  async extractDefinition(version: string): Promise<void> {
    const incoming = this.folder("incoming");
    await rm(incoming, { recursive: true, force: true });
    await mkdir(incoming, { recursive: true });
    const image = lifeosImage(this.scope.registry, "updater", version);
    await this.run(
      dockerCommands.removeDefinitionContainer(this.scope, version),
      SHORT_MS,
    ).catch(() => undefined);
    try {
      await this.run(
        dockerCommands.createDefinitionContainer(this.scope, version, image),
        SHORT_MS,
      );
      await this.docker.pipeToFolder(
        dockerCommands.copyDefinition(this.scope, version),
        incoming,
        { timeoutMs: SHORT_MS },
      );
    } catch (error) {
      throw new StackFailure(
        "definition-invalid",
        `The stack definition of version ${version} could not be read from ${image}: ${messageOf(error)}`,
        outputOf(error),
      );
    } finally {
      await this.run(
        dockerCommands.removeDefinitionContainer(this.scope, version),
        SHORT_MS,
      ).catch(() => undefined);
    }
    if (!existsSync(`${incoming}/${COMPOSE_FILE}`)) {
      throw new StackFailure(
        "definition-invalid",
        `The image ${image} carries no ${COMPOSE_FILE}.`,
      );
    }
    await writeFile(`${incoming}/${VERSION_FILE}`, versionFileText(version), {
      mode: 0o644,
    });
  }

  async readDefinition(slot: DefinitionSlot): Promise<DefinitionFacts> {
    const version = await this.versionOf(slot);
    const manifestFile = `${this.folder(slot)}/${MANIFEST_FILE}`;
    const manifest = existsSync(manifestFile)
      ? stackManifestSchema.parse(
          JSON.parse(await readFile(manifestFile, "utf8")),
        )
      : MANIFEST_OF_VERSIONS_WITHOUT_ONE;
    let config: z.infer<typeof composeConfigSchema>;
    try {
      config = composeConfigSchema.parse(
        JSON.parse(
          (await this.run(dockerCommands.config(this.scope, slot), SHORT_MS))
            .stdout,
        ),
      );
    } catch (error) {
      throw new StackFailure(
        "definition-invalid",
        `The stack definition of version ${version} is not valid: ${messageOf(error)}`,
        outputOf(error),
      );
    }
    const services = Object.entries(config.services).map(([name, service]) => ({
      name,
      image: service.image ?? "",
      profiles: service.profiles ?? [],
    }));
    for (const service of services) {
      const refusal = imageRefusal(service.image, this.scope.registry, version);
      if (refusal !== null) {
        throw new StackFailure(
          "definition-invalid",
          `Service ${service.name}: ${refusal}`,
        );
      }
    }
    const names = new Set(services.map((service) => service.name));
    const missing = servicesMissingFrom(manifest, names);
    if (missing.length > 0 && slot === "incoming") {
      throw new StackFailure(
        "definition-invalid",
        `The stack definition of version ${version} has no service ${missing.join(", ")}.`,
      );
    }
    return { version, manifest, services };
  }

  async pullServices(
    slot: DefinitionSlot,
    services: readonly string[],
  ): Promise<void> {
    try {
      await this.run(
        dockerCommands.pull(this.scope, slot, services),
        PULL_LIMIT_MS,
      );
    } catch (error) {
      throw this.pullFailure(error, `the images of ${services.join(", ")}`);
    }
  }

  async promoteIncoming(): Promise<void> {
    const previous = this.folder("previous");
    await rm(previous, { recursive: true, force: true });
    await rename(this.folder("current"), previous);
    await rename(this.folder("incoming"), this.folder("current"));
  }

  async putPreviousBack(): Promise<void> {
    const incoming = this.folder("incoming");
    await rm(incoming, { recursive: true, force: true });
    await rename(this.folder("current"), incoming);
    await rename(this.folder("previous"), this.folder("current"));
  }

  async stop(slot: DefinitionSlot, services: readonly string[]): Promise<void> {
    await this.wrap("apply-failed", "Stopping the services", () =>
      this.run(dockerCommands.stop(this.scope, slot, services), STOP_MS),
    );
  }

  async up(
    slot: DefinitionSlot,
    services: readonly string[],
    signal: AbortSignal,
  ): Promise<void> {
    await this.wrap("apply-failed", "Starting the version", () =>
      this.run(
        dockerCommands.up(this.scope, slot, services),
        HEALTH_LIMIT_MS + SHORT_MS,
        signal,
      ),
    );
  }

  async upUpdater(slot: DefinitionSlot, updater: string): Promise<void> {
    await this.wrap("handover-failed", "Starting the updater", () =>
      this.run(
        dockerCommands.upUpdater(this.scope, slot, updater),
        UPDATER_UP_MS,
      ),
    );
  }

  async services(slot: DefinitionSlot): Promise<ObservedService[]> {
    return servicesOfPs(
      (await this.run(dockerCommands.ps(this.scope, slot), SHORT_MS)).stdout,
    );
  }

  async logs(
    slot: DefinitionSlot,
    services: readonly string[],
  ): Promise<string> {
    const output = await this.run(
      dockerCommands.logs(this.scope, slot, services),
      SHORT_MS,
    );
    return [output.stdout, output.stderr]
      .filter((text) => text.trim() !== "")
      .join("\n");
  }

  async migrationLevel(
    slot: DefinitionSlot,
    tools: string,
  ): Promise<MigrationLevel> {
    return this.wrap("backup-failed", "Reading the migration level", async () =>
      migrationLevelSchema.parse(
        lastJsonLine(
          (
            await this.run(
              dockerCommands.migrationLevel(this.scope, slot, tools),
              TOOLS_MS,
            )
          ).stdout,
        ),
      ),
    );
  }

  async preUpdateBackup(
    slot: DefinitionSlot,
    tools: string,
    from: string,
    to: string,
  ): Promise<BackupReference> {
    return this.wrap(
      "backup-failed",
      "The backup before the update",
      async () =>
        backupResultSchema.parse(
          lastJsonLine(
            (
              await this.run(
                dockerCommands.preUpdateBackup(
                  this.scope,
                  slot,
                  tools,
                  from,
                  to,
                ),
                TOOLS_MS,
              )
            ).stdout,
          ),
        ).backup,
    );
  }

  async preResetBackup(
    slot: DefinitionSlot,
    tools: string,
  ): Promise<BackupReference> {
    return this.wrap(
      "backup-failed",
      "The backup before the reset",
      async () =>
        backupResultSchema.parse(
          lastJsonLine(
            (
              await this.run(
                dockerCommands.preResetBackup(this.scope, slot, tools),
                TOOLS_MS,
              )
            ).stdout,
          ),
        ).backup,
    );
  }

  async restoreBackup(
    slot: DefinitionSlot,
    tools: string,
    backupName: string,
  ): Promise<RestoreOutcome> {
    return this.wrap(
      "restore-failed",
      `The restore of ${backupName}`,
      async () => {
        const result = restoreResultSchema.parse(
          lastJsonLine(
            (
              await this.run(
                dockerCommands.restoreBackup(
                  this.scope,
                  slot,
                  tools,
                  backupName,
                ),
                TOOLS_MS,
              )
            ).stdout,
          ),
        );
        return {
          replacedDatabase:
            result.replaced?.fate === "kept" ? result.replaced.name : null,
        };
      },
    );
  }

  async dropReplacedDatabase(
    slot: DefinitionSlot,
    tools: string,
    name: string,
  ): Promise<void> {
    await this.wrap("apply-failed", `Dropping ${name}`, () =>
      this.run(
        dockerCommands.dropReplacedDatabase(this.scope, slot, tools, name),
        STOP_MS,
      ),
    );
  }

  async startHandover(
    slot: DefinitionSlot,
    updater: string,
    operationId: string,
  ): Promise<void> {
    await this.wrap(
      "handover-failed",
      "Starting the helper of the updater",
      () =>
        this.run(
          dockerCommands.startHandover(this.scope, slot, updater, operationId),
          SHORT_MS,
        ),
    );
  }

  private async wrap<T>(
    failure: StackFailure["failure"],
    what: string,
    work: () => Promise<T>,
  ): Promise<T> {
    try {
      return await work();
    } catch (error) {
      if (error instanceof StackFailure) {
        throw error;
      }
      throw new StackFailure(
        failure,
        `${what} failed: ${messageOf(error)}`,
        outputOf(error),
      );
    }
  }
}
