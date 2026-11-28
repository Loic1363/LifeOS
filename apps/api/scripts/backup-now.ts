import { type BackupKind } from "../src/domain/backups/backup-name.ts";
import { parseSemanticVersion } from "../src/domain/updates/semantic-version.ts";
import {
  type UpdateLink,
  rotateBackups,
  takeBackup,
} from "./operations/backup-store.ts";
import {
  commandOutput,
  operationsContext,
  parseArguments,
  runCommand,
  sizeText,
} from "./operations/command-line.ts";
import {
  databaseNameOfUrl,
  requireDatabaseName,
} from "./operations/database-names.ts";

export const KIND_OPTION = "--kind";
export const FROM_OPTION = "--from";
export const TO_OPTION = "--to";
export const JSON_FLAG = "--json";

const KINDS_ON_REQUEST: readonly BackupKind[] = [
  "manual",
  "pre-update",
  "pre-reset",
];

export interface BackupNowRequest {
  readonly database: string | null;
  readonly kind: BackupKind;
  readonly update: UpdateLink | null;
  readonly json: boolean;
}

function versionOf(text: string | undefined, option: string): string {
  if (text === undefined || parseSemanticVersion(text) === null) {
    throw new Error(`${option} must be a version such as 0.2.0`);
  }
  return text;
}

export function readBackupNowRequest(
  args: readonly string[],
): BackupNowRequest {
  const { positional, flags, values } = parseArguments(
    args,
    [JSON_FLAG],
    [KIND_OPTION, FROM_OPTION, TO_OPTION],
  );
  const kindText = values.get(KIND_OPTION) ?? "manual";
  const kind = KINDS_ON_REQUEST.find((candidate) => candidate === kindText);
  if (kind === undefined) {
    throw new Error(
      `${KIND_OPTION} must be one of ${KINDS_ON_REQUEST.join(", ")}`,
    );
  }
  const linked = values.has(FROM_OPTION) || values.has(TO_OPTION);
  if (kind === "pre-update" || linked) {
    if (kind !== "pre-update") {
      throw new Error(
        `${FROM_OPTION} and ${TO_OPTION} belong to a backup of kind pre-update`,
      );
    }
    return {
      database: positional[0] ?? null,
      kind,
      update: {
        from: versionOf(values.get(FROM_OPTION), FROM_OPTION),
        to: versionOf(values.get(TO_OPTION), TO_OPTION),
      },
      json: flags.has(JSON_FLAG),
    };
  }
  return {
    database: positional[0] ?? null,
    kind,
    update: null,
    json: flags.has(JSON_FLAG),
  };
}

export async function backupNow(args: readonly string[]): Promise<void> {
  const { environment, client } = operationsContext();
  const request = readBackupNowRequest(args);
  const output = commandOutput(request.json);
  const database = requireDatabaseName(
    request.database ?? databaseNameOfUrl(environment.databaseUrl),
  );
  output.say(`Backing up the database ${database}…`);
  const taken = await takeBackup({
    client,
    database,
    backupsFolder: environment.backupsFolder,
    overridesFolder: environment.overridesFolder,
    kind: request.kind,
    version: environment.version,
    now: new Date(),
    ...(request.update === null ? {} : { update: request.update }),
  });
  output.say(
    `Backup ${taken.name} written to ${taken.folder} (${sizeText(taken.sizeBytes)}).`,
  );
  const removed = await rotateBackups(
    environment.backupsFolder,
    environment.timeZone,
  );
  for (const name of removed) {
    output.say(`Removed ${name}, beyond the retention rule.`);
  }
  output.result({
    backup: { name: taken.name, createdAt: taken.createdAt.toISOString() },
  });
}

export function run(args: readonly string[]): Promise<void> {
  return runCommand(() => backupNow(args));
}

if (import.meta.main) {
  await run(process.argv.slice(2));
}
