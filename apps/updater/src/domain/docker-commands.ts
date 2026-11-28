import { BACKUP_NAME_PATTERN, parseSemanticVersion } from "@lifeos/contracts";
import { definitionContainerName, isUpdaterImage } from "./images.ts";
import {
  COMPOSE_FILE,
  DEFINITION_FOLDER_IN_IMAGE,
  VERSION_FILE,
  isServiceName,
} from "./stack-manifest.ts";

export const DEFINITION_SLOTS = ["current", "previous", "incoming"] as const;

export type DefinitionSlot = (typeof DEFINITION_SLOTS)[number];

export const DATABASE_NAME = "lifeos";
export const LOG_LINES = "200";

export interface DockerScope {
  readonly project: string;
  readonly dataDir: string;
  readonly registry: string;
}

export type DockerArguments = readonly string[];

export function stackFolder(dataDir: string): string {
  return `${dataDir}/stack`;
}

export function slotFolder(dataDir: string, slot: DefinitionSlot): string {
  return `${stackFolder(dataDir)}/${slot}`;
}

export function hostEnvironmentFile(dataDir: string): string {
  return `${stackFolder(dataDir)}/host.env`;
}

export function productionEnvironmentFile(dataDir: string): string {
  return `${dataDir}/.env.production`;
}

export function composePrefix(
  scope: DockerScope,
  slot: DefinitionSlot,
): DockerArguments {
  const folder = slotFolder(scope.dataDir, slot);
  return [
    "compose",
    "-p",
    scope.project,
    "--project-directory",
    scope.dataDir,
    "-f",
    `${folder}/${COMPOSE_FILE}`,
    "--env-file",
    productionEnvironmentFile(scope.dataDir),
    "--env-file",
    hostEnvironmentFile(scope.dataDir),
    "--env-file",
    `${folder}/${VERSION_FILE}`,
  ];
}

const compose = (
  scope: DockerScope,
  slot: DefinitionSlot,
  rest: readonly string[],
): DockerArguments => [...composePrefix(scope, slot), ...rest];

const toolsRun = (tools: string, command: readonly string[]) => [
  "run",
  "--rm",
  "--no-deps",
  "-T",
  tools,
  ...command,
];

export const dockerCommands = {
  imageId: (image: string): DockerArguments => [
    "image",
    "inspect",
    "--format",
    "{{.Id}}",
    image,
  ],
  pullImage: (image: string): DockerArguments => ["pull", "--quiet", image],
  createDefinitionContainer: (
    scope: DockerScope,
    version: string,
    image: string,
  ): DockerArguments => [
    "create",
    "--name",
    definitionContainerName(scope.project, version),
    "--label",
    `lifeos.updater.project=${scope.project}`,
    image,
  ],
  copyDefinition: (scope: DockerScope, version: string): DockerArguments => [
    "cp",
    `${definitionContainerName(scope.project, version)}:${DEFINITION_FOLDER_IN_IMAGE}/.`,
    "-",
  ],
  removeDefinitionContainer: (
    scope: DockerScope,
    version: string,
  ): DockerArguments => [
    "rm",
    "--force",
    definitionContainerName(scope.project, version),
  ],
  config: (scope: DockerScope, slot: DefinitionSlot): DockerArguments =>
    compose(scope, slot, ["config", "--format", "json"]),
  pull: (
    scope: DockerScope,
    slot: DefinitionSlot,
    services: readonly string[],
  ): DockerArguments =>
    compose(scope, slot, [
      "pull",
      "--policy",
      "missing",
      "--quiet",
      ...services,
    ]),
  up: (
    scope: DockerScope,
    slot: DefinitionSlot,
    services: readonly string[],
  ): DockerArguments =>
    compose(scope, slot, ["up", "-d", "--remove-orphans", ...services]),
  upUpdater: (
    scope: DockerScope,
    slot: DefinitionSlot,
    updater: string,
  ): DockerArguments =>
    compose(scope, slot, ["up", "-d", "--no-deps", updater]),
  stop: (
    scope: DockerScope,
    slot: DefinitionSlot,
    services: readonly string[],
  ): DockerArguments => compose(scope, slot, ["stop", ...services]),
  ps: (scope: DockerScope, slot: DefinitionSlot): DockerArguments =>
    compose(scope, slot, ["ps", "--all", "--format", "json"]),
  logs: (
    scope: DockerScope,
    slot: DefinitionSlot,
    services: readonly string[],
  ): DockerArguments =>
    compose(scope, slot, [
      "logs",
      "--no-color",
      "--tail",
      LOG_LINES,
      ...services,
    ]),
  migrationLevel: (
    scope: DockerScope,
    slot: DefinitionSlot,
    tools: string,
  ): DockerArguments =>
    compose(scope, slot, toolsRun(tools, ["migration:level"])),
  preUpdateBackup: (
    scope: DockerScope,
    slot: DefinitionSlot,
    tools: string,
    from: string,
    to: string,
  ): DockerArguments =>
    compose(
      scope,
      slot,
      toolsRun(tools, [
        "backup:now",
        "--kind",
        "pre-update",
        "--from",
        from,
        "--to",
        to,
        "--json",
      ]),
    ),
  preResetBackup: (
    scope: DockerScope,
    slot: DefinitionSlot,
    tools: string,
  ): DockerArguments =>
    compose(
      scope,
      slot,
      toolsRun(tools, ["backup:now", "--kind", "pre-reset", "--json"]),
    ),
  restoreBackup: (
    scope: DockerScope,
    slot: DefinitionSlot,
    tools: string,
    backupName: string,
  ): DockerArguments =>
    compose(
      scope,
      slot,
      toolsRun(tools, [
        "backup:restore",
        backupName,
        "--production",
        "--confirm",
        DATABASE_NAME,
        "--json",
      ]),
    ),
  dropReplacedDatabase: (
    scope: DockerScope,
    slot: DefinitionSlot,
    tools: string,
    name: string,
  ): DockerArguments =>
    compose(scope, slot, toolsRun(tools, ["database:drop-replaced", name])),
  startHandover: (
    scope: DockerScope,
    slot: DefinitionSlot,
    updater: string,
    operationId: string,
  ): DockerArguments =>
    compose(scope, slot, [
      "run",
      "-d",
      "--rm",
      "--no-deps",
      updater,
      "handover",
      operationId,
    ]),
} as const;

const REPLACED_DATABASE_PATTERN = new RegExp(
  `^${DATABASE_NAME}_before_\\d{14}$`,
);
const OPERATION_ID_PATTERN = /^\d{8}T\d{6}Z-[0-9a-f]{4}$/;

function isVersion(text: string | undefined): text is string {
  return text !== undefined && parseSemanticVersion(text) !== null;
}

function sameArguments(
  left: readonly string[],
  right: readonly string[],
): boolean {
  return (
    left.length === right.length &&
    left.every((value, index) => value === right[index])
  );
}

function startsWith(
  args: readonly string[],
  prefix: readonly string[],
): boolean {
  return prefix.every((value, index) => args[index] === value);
}

function areServices(names: readonly string[]): boolean {
  return names.length > 0 && names.every((name) => isServiceName(name));
}

export const RESTORABLE_BACKUP_SUFFIXES = [
  "-pre-update",
  "-pre-reset",
] as const;

function isRestorableBackupName(name: string | undefined): boolean {
  return (
    name !== undefined &&
    BACKUP_NAME_PATTERN.test(name) &&
    RESTORABLE_BACKUP_SUFFIXES.some((suffix) => name.endsWith(suffix))
  );
}

const PRE_RESET_BACKUP_ARGUMENTS = ["--kind", "pre-reset", "--json"] as const;

function toolsCommandAllowed(command: readonly string[]): boolean {
  const [name, ...rest] = command;
  switch (name) {
    case "migration:level":
      return rest.length === 0;
    case "backup:now":
      if (sameArguments(rest, PRE_RESET_BACKUP_ARGUMENTS)) {
        return true;
      }
      return (
        rest.length === 7 &&
        sameArguments(
          [
            rest[0] ?? "",
            rest[1] ?? "",
            rest[2] ?? "",
            rest[4] ?? "",
            rest[6] ?? "",
          ],
          ["--kind", "pre-update", "--from", "--to", "--json"],
        ) &&
        isVersion(rest[3]) &&
        isVersion(rest[5])
      );
    case "backup:restore":
      return (
        rest.length === 5 &&
        isRestorableBackupName(rest[0]) &&
        sameArguments(rest.slice(1), [
          "--production",
          "--confirm",
          DATABASE_NAME,
          "--json",
        ])
      );
    case "database:drop-replaced":
      return rest.length === 1 && REPLACED_DATABASE_PATTERN.test(rest[0] ?? "");
    default:
      return false;
  }
}

function composeSubcommandAllowed(rest: readonly string[]): boolean {
  const [subcommand, ...tail] = rest;
  switch (subcommand) {
    case "config":
      return sameArguments(tail, ["--format", "json"]);
    case "pull":
      return (
        startsWith(tail, ["--policy", "missing", "--quiet"]) &&
        areServices(tail.slice(3))
      );
    case "up":
      if (startsWith(tail, ["-d", "--no-deps"])) {
        return tail.length === 3 && areServices(tail.slice(2));
      }
      return (
        startsWith(tail, ["-d", "--remove-orphans"]) &&
        areServices(tail.slice(2))
      );
    case "stop":
      return areServices(tail);
    case "ps":
      return sameArguments(tail, ["--all", "--format", "json"]);
    case "logs":
      return (
        startsWith(tail, ["--no-color", "--tail", LOG_LINES]) &&
        areServices(tail.slice(3))
      );
    case "run":
      if (startsWith(tail, ["--rm", "--no-deps", "-T"])) {
        return (
          isServiceName(tail[3] ?? "") && toolsCommandAllowed(tail.slice(4))
        );
      }
      return (
        startsWith(tail, ["-d", "--rm", "--no-deps"]) &&
        tail.length === 6 &&
        isServiceName(tail[3] ?? "") &&
        tail[4] === "handover" &&
        OPERATION_ID_PATTERN.test(tail[5] ?? "")
      );
    default:
      return false;
  }
}

function composeAllowed(args: DockerArguments, scope: DockerScope): boolean {
  const slot = DEFINITION_SLOTS.find((candidate) =>
    startsWith(args, composePrefix(scope, candidate)),
  );
  if (slot === undefined) {
    return false;
  }
  return composeSubcommandAllowed(
    args.slice(composePrefix(scope, slot).length),
  );
}

function definitionContainerAllowed(
  args: DockerArguments,
  scope: DockerScope,
): boolean {
  const [command] = args;
  const versionOf = (name: string | undefined): string | null => {
    const prefix = `${scope.project}-definition-`;
    if (name?.startsWith(prefix) !== true) {
      return null;
    }
    const version = name.slice(prefix.length);
    return isVersion(version) ? version : null;
  };
  if (command === "create") {
    const version = versionOf(args[2]);
    return (
      args.length === 6 &&
      args[1] === "--name" &&
      version !== null &&
      args[3] === "--label" &&
      args[4] === `lifeos.updater.project=${scope.project}` &&
      args[5] === `${scope.registry}/lifeos-updater:${version}`
    );
  }
  if (command === "cp") {
    const [source = "", target] = args.slice(1);
    const suffix = `:${DEFINITION_FOLDER_IN_IMAGE}/.`;
    return (
      args.length === 3 &&
      target === "-" &&
      source.endsWith(suffix) &&
      versionOf(source.slice(0, -suffix.length)) !== null
    );
  }
  if (command === "rm") {
    return (
      args.length === 3 && args[1] === "--force" && versionOf(args[2]) !== null
    );
  }
  return false;
}

export function dockerCommandRefusal(
  args: DockerArguments,
  scope: DockerScope,
): string | null {
  const [command] = args;
  let allowed: boolean;
  switch (command) {
    case "compose":
      allowed = composeAllowed(args, scope);
      break;
    case "image":
      allowed =
        args.length === 5 &&
        sameArguments(args.slice(0, 4), [
          "image",
          "inspect",
          "--format",
          "{{.Id}}",
        ]) &&
        isUpdaterImage(args[4] ?? "", scope.registry);
      break;
    case "pull":
      allowed =
        args.length === 3 &&
        args[1] === "--quiet" &&
        isUpdaterImage(args[2] ?? "", scope.registry);
      break;
    case "create":
    case "cp":
    case "rm":
      allowed = definitionContainerAllowed(args, scope);
      break;
    default:
      allowed = false;
  }
  return allowed
    ? null
    : `The updater refuses the Docker command "docker ${args.join(" ")}": it is not one of its fixed actions on ${scope.project}.`;
}
