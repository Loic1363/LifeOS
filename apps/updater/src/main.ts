import { lookup } from "node:dns/promises";
import { readFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import type { UpdaterDependencies } from "./application/ports.ts";
import {
  PlanChanged,
  PlanRefused,
  UpdaterService,
} from "./application/updater-service.ts";
import { DockerCli } from "./infrastructure/docker-runner.ts";
import { DockerStack } from "./infrastructure/docker-stack.ts";
import { FileOperationStore } from "./infrastructure/file-operation-store.ts";
import {
  FolderBackupShelf,
  HttpApiHealth,
  StatfsDisk,
  randomHex,
} from "./infrastructure/host-probes.ts";
import {
  type UpdaterConfiguration,
  readUpdaterConfiguration,
} from "./interface/configuration.ts";
import { createUpdaterServer, normalisedAddress } from "./interface/server.ts";

function log(message: string): void {
  console.log(`${new Date().toISOString()} ${message}`);
}

function dependenciesOf(
  configuration: UpdaterConfiguration,
): UpdaterDependencies {
  const scope = {
    project: configuration.project,
    dataDir: configuration.dataDir,
    registry: configuration.registry,
  };
  return {
    stack: new DockerStack(scope, new DockerCli(scope, process.env)),
    store: new FileOperationStore(`${configuration.dataDir}/updater`),
    backups: new FolderBackupShelf(`${configuration.dataDir}/backups`),
    disk: new StatfsDisk(configuration.dataDir),
    apiHealth: new HttpApiHealth(configuration.apiHealthUrl),
    clock: { now: () => new Date() },
    sleep: (milliseconds) => sleep(milliseconds).then(() => undefined),
    random: randomHex,
    updaterVersion: configuration.updaterVersion,
  };
}

function secretReader(file: string): () => Promise<string | null> {
  let secret: string | null = null;
  let warned = false;
  return async () => {
    if (secret !== null) {
      return secret;
    }
    try {
      secret = (await readFile(file, "utf8")).trim();
      return secret;
    } catch {
      if (!warned) {
        warned = true;
        log(`The secret ${file} cannot be read: every request is refused.`);
      }
      return null;
    }
  };
}

function peerCheck(host: string): (address: string) => Promise<boolean> {
  return async (address) => {
    try {
      const addresses = await lookup(host, { all: true });
      return addresses.some(
        (entry) => normalisedAddress(entry.address) === address,
      );
    } catch {
      return false;
    }
  };
}

async function serve(configuration: UpdaterConfiguration): Promise<void> {
  const service = new UpdaterService(
    dependenciesOf(configuration),
    "service",
    log,
  );
  const server = createUpdaterServer({
    service,
    secret: secretReader(configuration.secretFile),
    peerAllowed: peerCheck(configuration.apiHost),
    log,
  });
  server.listen(configuration.port, () => {
    log(
      `Updater ${configuration.updaterVersion} of ${configuration.project} listening on ${String(configuration.port)}.`,
    );
  });
  const stop = () => {
    log("The updater stops.");
    server.close();
  };
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
  await service.recover();
}

function acceptedRestoreOf(args: readonly string[]): string | null {
  const index = args.indexOf("--restore");
  return index === -1 ? null : (args[index + 1] ?? null);
}

async function installFromCommandLine(
  service: UpdaterService,
  version: string,
  acceptedRestore: string | null,
): Promise<number> {
  try {
    const operation = await service.installFromCommandLine(
      version,
      acceptedRestore,
    );
    log(
      `Version ${operation.toVersion}: ${operation.state}${operation.reason === null ? "" : `. ${operation.reason}`}`,
    );
    return operation.state === "succeeded" ? 0 : 1;
  } catch (error) {
    if (error instanceof PlanChanged && error.plan.restore !== null) {
      log(
        `Going to ${version} restores the backup ${error.plan.restore.name} of ${error.plan.restore.createdAt}: what was entered since leaves LifeOS (a backup of it is taken first). To confirm, run the same command with --restore ${error.plan.restore.name}`,
      );
      return 1;
    }
    if (error instanceof PlanRefused || error instanceof PlanChanged) {
      log(error.message);
      return 1;
    }
    throw error;
  }
}

async function main(args: readonly string[]): Promise<number> {
  const [mode = "serve", argument] = args;
  const configuration = readUpdaterConfiguration(process.env);
  if (mode === "serve") {
    await serve(configuration);
    return 0;
  }
  const service = new UpdaterService(
    dependenciesOf(configuration),
    mode === "install" ? "command-line" : "service",
    log,
  );
  if (mode === "handover" && argument !== undefined) {
    return (await service.handover(argument)) ? 0 : 1;
  }
  if (mode === "install" && argument !== undefined) {
    return installFromCommandLine(service, argument, acceptedRestoreOf(args));
  }
  log(
    `Unknown command "${args.join(" ")}". Commands: serve, handover <operation>, install <version> [--restore <backup>].`,
  );
  return 2;
}

main(process.argv.slice(2)).then(
  (code) => {
    if (code !== 0) {
      process.exitCode = code;
    }
  },
  (error: unknown) => {
    log(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  },
);
