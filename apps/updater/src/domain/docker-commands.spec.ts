import { describe, expect, it } from "vitest";
import {
  type DockerScope,
  composePrefix,
  dockerCommandRefusal,
  dockerCommands,
} from "./docker-commands.ts";

const SCOPE: DockerScope = {
  project: "lifeos-production",
  dataDir: "/mnt/ssd/lifeos",
  registry: "ghcr.io/owner",
};

const BACKUP = "lifeos-2026-11-25T14-30-00Z-pre-update";

describe("the fixed actions of the updater", () => {
  const allowed: readonly (readonly string[])[] = [
    dockerCommands.imageId("ghcr.io/owner/lifeos-updater:0.2.1"),
    dockerCommands.pullImage("ghcr.io/owner/lifeos-updater:0.2.1"),
    dockerCommands.createDefinitionContainer(
      SCOPE,
      "0.2.1",
      "ghcr.io/owner/lifeos-updater:0.2.1",
    ),
    dockerCommands.copyDefinition(SCOPE, "0.2.1"),
    dockerCommands.removeDefinitionContainer(SCOPE, "0.2.1"),
    dockerCommands.config(SCOPE, "incoming"),
    dockerCommands.pull(SCOPE, "incoming", ["postgres", "api", "updater"]),
    dockerCommands.up(SCOPE, "current", [
      "postgres",
      "migrate",
      "api",
      "proxy",
    ]),
    dockerCommands.upUpdater(SCOPE, "previous", "updater"),
    dockerCommands.stop(SCOPE, "current", ["proxy", "api"]),
    dockerCommands.ps(SCOPE, "current"),
    dockerCommands.logs(SCOPE, "current", ["migrate", "api"]),
    dockerCommands.migrationLevel(SCOPE, "current", "tools"),
    dockerCommands.preUpdateBackup(SCOPE, "current", "tools", "0.2.0", "0.2.1"),
    dockerCommands.restoreBackup(SCOPE, "current", "tools", BACKUP),
    dockerCommands.dropReplacedDatabase(
      SCOPE,
      "current",
      "tools",
      "lifeos_before_20261125143000",
    ),
    dockerCommands.startHandover(
      SCOPE,
      "current",
      "updater",
      "20261125T143000Z-0a1b",
    ),
  ];

  it.each(allowed.map((args) => [args.join(" "), args]))(
    "allows %s",
    (_, args) => {
      expect(dockerCommandRefusal(args, SCOPE)).toBeNull();
    },
  );

  it("always names the project, its folder and its environment files", () => {
    expect(composePrefix(SCOPE, "current")).toEqual([
      "compose",
      "-p",
      "lifeos-production",
      "--project-directory",
      "/mnt/ssd/lifeos",
      "-f",
      "/mnt/ssd/lifeos/stack/current/compose.prod.yaml",
      "--env-file",
      "/mnt/ssd/lifeos/.env.production",
      "--env-file",
      "/mnt/ssd/lifeos/stack/host.env",
      "--env-file",
      "/mnt/ssd/lifeos/stack/current/version.env",
    ]);
  });
});

describe("everything else is refused", () => {
  const current = composePrefix(SCOPE, "current");
  const other = composePrefix(
    { ...SCOPE, project: "other-project" },
    "current",
  );
  const refused: readonly [string, readonly string[]][] = [
    ["a prune", ["system", "prune", "-f"]],
    ["an image prune", ["image", "prune", "-a"]],
    ["a container of another use", ["rm", "--force", "old-container"]],
    ["a stop outside Compose", ["stop", "old-container"]],
    ["a network removal", ["network", "rm", "old-network"]],
    ["a volume removal", ["volume", "rm", "old-volume"]],
    ["a command in a container", [...current, "exec", "postgres", "sh"]],
    ["compose down", [...current, "down"]],
    ["compose down with volumes", [...current, "down", "-v"]],
    ["compose rm", [...current, "rm", "-f"]],
    ["compose kill", [...current, "kill"]],
    ["another project", [...other, "up", "-d", "--remove-orphans", "api"]],
    [
      "the project by its option only",
      ["compose", "-p", "lifeos-production", "ps"],
    ],
    [
      "another compose file",
      [
        ...current.slice(0, 6),
        "/tmp/evil.yaml",
        ...current.slice(7),
        "ps",
        "--all",
        "--format",
        "json",
      ],
    ],
    [
      "an unknown tools command",
      [
        ...current,
        "run",
        "--rm",
        "--no-deps",
        "-T",
        "tools",
        "data:import",
        "/backups/x.sql.gz",
      ],
    ],
    [
      "a shell in the tools",
      [...current, "run", "--rm", "--no-deps", "-T", "tools", "sh", "-c", "id"],
    ],
    [
      "a restore of a daily backup",
      [
        ...current,
        "run",
        "--rm",
        "--no-deps",
        "-T",
        "tools",
        "backup:restore",
        "lifeos-2026-11-25T02-30-00Z-daily",
        "--production",
        "--confirm",
        "lifeos",
        "--json",
      ],
    ],
    [
      "a restore of a path",
      [
        ...current,
        "run",
        "--rm",
        "--no-deps",
        "-T",
        "tools",
        "backup:restore",
        "/backups/../etc",
        "--production",
        "--confirm",
        "lifeos",
        "--json",
      ],
    ],
    [
      "a restore into another database",
      [
        ...current,
        "run",
        "--rm",
        "--no-deps",
        "-T",
        "tools",
        "backup:restore",
        BACKUP,
        "--production",
        "--confirm",
        "postgres",
        "--json",
      ],
    ],
    [
      "a restore with another target",
      [
        ...current,
        "run",
        "--rm",
        "--no-deps",
        "-T",
        "tools",
        "backup:restore",
        BACKUP,
        "other_test",
        "--production",
        "--confirm",
        "lifeos",
        "--json",
      ],
    ],
    [
      "a drop of the live database",
      [
        ...current,
        "run",
        "--rm",
        "--no-deps",
        "-T",
        "tools",
        "database:drop-replaced",
        "lifeos",
      ],
    ],
    [
      "a backup with a made-up version",
      [
        ...current,
        "run",
        "--rm",
        "--no-deps",
        "-T",
        "tools",
        "backup:now",
        "--kind",
        "pre-update",
        "--from",
        "$(id)",
        "--to",
        "0.2.1",
        "--json",
      ],
    ],
    ["a pull of any image", ["pull", "--quiet", "alpine:latest"]],
    [
      "a pull of an image of another registry",
      ["pull", "--quiet", "evil.example/lifeos-updater:0.2.1"],
    ],
    [
      "a definition container of another image",
      [
        "create",
        "--name",
        "lifeos-production-definition-0.2.1",
        "--label",
        "lifeos.updater.project=lifeos-production",
        "alpine:latest",
      ],
    ],
    ["a copy out of another container", ["cp", "old-container:/etc/.", "-"]],
    [
      "a copy into a container",
      ["cp", "-", "lifeos-production-definition-0.2.1:/lifeos-stack/."],
    ],
    [
      "a handover with a shell",
      [...current, "run", "-d", "--rm", "--no-deps", "updater", "sh"],
    ],
    [
      "an extra option on up",
      [...current, "up", "-d", "--remove-orphans", "--force-recreate"],
    ],
    [
      "a pull that always downloads",
      [...current, "pull", "--policy", "always", "--quiet", "api"],
    ],
    ["a service name with a path", [...current, "stop", "../api"]],
    ["nothing", []],
  ];

  it.each(refused)("refuses %s", (_, args) => {
    expect(dockerCommandRefusal(args, SCOPE)).toContain("refuses");
  });
});

describe("the two fixed actions of a fresh start", () => {
  const current = composePrefix(SCOPE, "current");
  const tools = [...current, "run", "--rm", "--no-deps", "-T", "tools"];
  const PRE_RESET = "lifeos-2026-11-27T21-10-00Z-pre-reset";
  const restore = (name: string, ...rest: string[]) => [
    ...tools,
    "backup:restore",
    name,
    ...rest,
  ];
  const CONFIRMED = ["--production", "--confirm", "lifeos", "--json"];

  it("allows the backup before a reset, exactly as the updater builds it", () => {
    const command = dockerCommands.preResetBackup(SCOPE, "current", "tools");

    expect(command.slice(current.length)).toEqual([
      "run",
      "--rm",
      "--no-deps",
      "-T",
      "tools",
      "backup:now",
      "--kind",
      "pre-reset",
      "--json",
    ]);
    expect(dockerCommandRefusal(command, SCOPE)).toBeNull();
  });

  it("allows the restore of a backup taken before a reset, into lifeos only", () => {
    const command = dockerCommands.restoreBackup(
      SCOPE,
      "current",
      "tools",
      PRE_RESET,
    );

    expect(command).toEqual(restore(PRE_RESET, ...CONFIRMED));
    expect(dockerCommandRefusal(command, SCOPE)).toBeNull();
  });

  const refused: readonly [string, readonly string[]][] = [
    [
      "a backup before a reset of a named database",
      [...tools, "backup:now", "postgres", "--kind", "pre-reset", "--json"],
    ],
    [
      "a backup before a reset linked to versions",
      [
        ...tools,
        "backup:now",
        "--kind",
        "pre-reset",
        "--from",
        "0.2.0",
        "--to",
        "0.2.1",
        "--json",
      ],
    ],
    [
      "a backup before a reset without the JSON answer",
      [...tools, "backup:now", "--kind", "pre-reset"],
    ],
    [
      "a backup of another kind on request",
      [...tools, "backup:now", "--kind", "manual", "--json"],
    ],
    ["a daily backup", [...tools, "backup:now", "--kind", "daily", "--json"]],
    [
      "a restore of a manual backup",
      restore("lifeos-2026-11-27T21-10-00Z-manual", ...CONFIRMED),
    ],
    [
      "a restore of a backup taken before a migration",
      restore("lifeos-2026-11-27T21-10-00Z-pre-migration", ...CONFIRMED),
    ],
    [
      "a restore of a name that only ends like a backup taken before a reset",
      restore("../../etc/passwd-pre-reset", ...CONFIRMED),
    ],
    [
      "a restore of a file path",
      restore(
        "/backups/lifeos-2026-11-27T21-10-00Z-pre-reset/database.sql.gz",
        ...CONFIRMED,
      ),
    ],
    [
      "a restore of a backup taken before a reset into another database",
      restore(PRE_RESET, "--production", "--confirm", "postgres", "--json"),
    ],
    [
      "a restore of a backup taken before a reset with a target database",
      restore(PRE_RESET, "lifeos_other", ...CONFIRMED),
    ],
    [
      "a restore of a backup taken before a reset without the confirmation",
      restore(PRE_RESET, "--production", "--json"),
    ],
    [
      "a restore of a backup taken before a reset in another project",
      [
        ...composePrefix({ ...SCOPE, project: "other-project" }, "current"),
        "run",
        "--rm",
        "--no-deps",
        "-T",
        "tools",
        "backup:restore",
        PRE_RESET,
        ...CONFIRMED,
      ],
    ],
  ];

  it.each(refused)("refuses %s", (_, args) => {
    expect(dockerCommandRefusal(args, SCOPE)).toContain(
      "is not one of its fixed actions",
    );
  });
});
