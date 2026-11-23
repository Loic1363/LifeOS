import { needsCatchUp } from "../src/domain/backups/backup-freshness.ts";
import { nextDailyRun } from "../src/domain/backups/daily-run.ts";
import {
  listBackups,
  removeUnfinishedBackups,
  rotateBackups,
  takeBackup,
} from "./operations/backup-store.ts";
import {
  type OperationsContext,
  localTimeText,
  operationsContext,
  runCommand,
  sizeText,
} from "./operations/command-line.ts";
import { waitUntilReachable } from "./operations/database-admin.ts";
import {
  databaseNameOfUrl,
  requireDatabaseName,
} from "./operations/database-names.ts";

const RETRY_AFTER_FAILURE_MS = 15 * 60 * 1000;

let stopping = false;
let wakeUp: (() => void) | null = null;

function sleepUntil(instant: Date): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(
      resolve,
      Math.max(0, instant.getTime() - Date.now()),
    );
    wakeUp = () => {
      clearTimeout(timer);
      resolve();
    };
  });
}

function stop(): void {
  stopping = true;
  wakeUp?.();
}

function isStopping(): boolean {
  return stopping;
}

async function dailyBackup(context: OperationsContext): Promise<boolean> {
  const { environment, client } = context;
  try {
    const taken = await takeBackup({
      client,
      database: requireDatabaseName(databaseNameOfUrl(environment.databaseUrl)),
      backupsFolder: environment.backupsFolder,
      overridesFolder: environment.overridesFolder,
      kind: "daily",
      version: environment.version,
      now: new Date(),
    });
    console.log(`Backup ${taken.name} written (${sizeText(taken.sizeBytes)}).`);
    for (const name of await rotateBackups(
      environment.backupsFolder,
      environment.timeZone,
    )) {
      console.log(`Removed ${name}, beyond the retention rule.`);
    }
    return true;
  } catch (error) {
    console.error(
      `The daily backup failed: ${error instanceof Error ? error.message : String(error)}`,
    );
    return false;
  }
}

export async function runBackupService(): Promise<void> {
  const context = operationsContext();
  const { environment } = context;
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
  for (const name of await removeUnfinishedBackups(environment.backupsFolder)) {
    console.log(`Removed the unfinished backup ${name}.`);
  }
  await waitUntilReachable(
    context.client,
    requireDatabaseName(databaseNameOfUrl(environment.databaseUrl)),
  );
  if (needsCatchUp(await listBackups(environment.backupsFolder), new Date())) {
    console.log("The last backup is more than 24 hours old: taking one now.");
    await dailyBackup(context);
  }
  while (!isStopping()) {
    const next = nextDailyRun(
      new Date(),
      environment.backupMinute,
      environment.timeZone,
    );
    console.log(
      `Next backup at ${localTimeText(next, environment.timeZone)} (${environment.timeZone}).`,
    );
    await sleepUntil(next);
    if (isStopping()) {
      break;
    }
    while (!(await dailyBackup(context)) && !isStopping()) {
      await sleepUntil(new Date(Date.now() + RETRY_AFTER_FAILURE_MS));
    }
  }
  console.log("The backup service stopped.");
}

export function run(): Promise<void> {
  return runCommand(() => runBackupService());
}

if (import.meta.main) {
  await run();
}
