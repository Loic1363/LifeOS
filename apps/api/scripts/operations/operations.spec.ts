import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { exportFileName } from "../export-data.ts";
import { PRODUCTION_FLAG, restoreRefusal } from "../restore-backup.ts";
import { localTimeText, parseArguments, sizeText } from "./command-line.ts";
import {
  databaseNameOfUrl,
  incomingNameOf,
  isTestDatabase,
  isValidDatabaseName,
  quotedIdentifier,
  quotedLiteral,
  replacedNameOf,
  requireDatabaseName,
} from "./database-names.ts";
import { differencesBetween, rowCountsOfDumpLines } from "./dump-rows.ts";
import { migrationPlan } from "./migration-plan.ts";
import { readOperationsEnvironment } from "./operations-environment.ts";
import {
  developmentPostgresClient,
  localPostgresClient,
} from "./postgres-client.ts";

const URL_TEXT = "postgresql://lifeos:s%40cret@postgres:5432/lifeos";
const ROOT = resolve("/srv/lifeos");

describe("the names of databases", () => {
  it("accept lower-case names and refuse the rest", () => {
    expect(isValidDatabaseName("lifeos")).toBe(true);
    expect(isValidDatabaseName("lifeos_verify_test")).toBe(true);
    expect(isValidDatabaseName("LifeOS")).toBe(false);
    expect(isValidDatabaseName("life os")).toBe(false);
    expect(isValidDatabaseName('lifeos"; DROP')).toBe(false);
    expect(isValidDatabaseName("postgres")).toBe(false);
    expect(() => requireDatabaseName("a".repeat(50))).toThrow(
      "too long to be restored safely",
    );
  });

  it("tell test databases apart", () => {
    expect(isTestDatabase("lifeos_test")).toBe(true);
    expect(isTestDatabase("lifeos")).toBe(false);
    expect(isTestDatabase("lifeos_testing")).toBe(false);
  });

  it("name the incoming and the replaced database", () => {
    expect(incomingNameOf("lifeos")).toBe("lifeos_incoming");
    expect(replacedNameOf("lifeos", new Date("2026-11-24T02:30:05Z"))).toBe(
      "lifeos_before_20261124023005",
    );
  });

  it("read the database of a URL and quote names and texts", () => {
    expect(databaseNameOfUrl(URL_TEXT)).toBe("lifeos");
    expect(() => databaseNameOfUrl("postgresql://a@b/")).toThrow();
    expect(quotedIdentifier('a"b')).toBe('"a""b"');
    expect(quotedLiteral("it's")).toBe("'it''s'");
  });
});

describe("the rows of a dump", () => {
  const DUMP = [
    "SET client_encoding = 'UTF8';",
    "COPY public.day_log (date, weight_kg) FROM stdin;",
    "2026-11-23\t101.20",
    "2026-11-24\t\\N",
    "\\.",
    "",
    'COPY public."_prisma_migrations" (id, migration_name) FROM stdin;',
    "a\t20261120190000_files_quick_access",
    "\\.",
    "COPY public.files_session (id) FROM stdin;",
    "\\.",
  ];

  it("are counted per table, empty tables included", () => {
    expect(rowCountsOfDumpLines(DUMP)).toEqual(
      new Map([
        ["day_log", 2],
        ["_prisma_migrations", 1],
        ["files_session", 0],
      ]),
    );
  });

  it("are compared with the rows of a database", () => {
    expect(
      differencesBetween(
        new Map([
          ["day_log", 2],
          ["goals", 1],
        ]),
        new Map([
          ["day_log", 2],
          ["goals", 0],
          ["extra", 3],
        ]),
      ),
    ).toEqual([
      { table: "extra", inDump: null, inDatabase: 3 },
      { table: "goals", inDump: 1, inDatabase: 0 },
    ]);
  });
});

describe("the migrations at start", () => {
  it("are those of the version that the database has not applied, in order", () => {
    expect(
      migrationPlan(
        ["20261120190000_files_quick_access", "20261119200000_files_lock"],
        ["20261119200000_files_lock"],
      ),
    ).toEqual({ pending: ["20261120190000_files_quick_access"], unknown: [] });
  });

  it("name the migrations of a newer version that this one does not know", () => {
    expect(
      migrationPlan(
        ["20261119200000_files_lock"],
        ["20261119200000_files_lock", "20261201000000_next"],
      ),
    ).toEqual({ pending: [], unknown: ["20261201000000_next"] });
  });
});

describe("the operations environment", () => {
  it("reads the folders, the time of the backup and the client", () => {
    expect(
      readOperationsEnvironment(
        {
          DATABASE_URL: URL_TEXT,
          BACKUPS_PATH: "/backups",
          OVERRIDES_PATH: "/overrides",
          BACKUP_TIME: "04:15",
          LIFEOS_POSTGRES_CLIENT: "local",
          LIFEOS_VERSION: "0.1.0",
        },
        ROOT,
        "Europe/Brussels",
      ),
    ).toEqual({
      databaseUrl: URL_TEXT,
      backupsFolder: resolve("/backups"),
      exportsFolder: join(ROOT, "exports"),
      overridesFolder: resolve("/overrides"),
      timeZone: "Europe/Brussels",
      backupMinute: 4 * 60 + 15,
      client: "local",
      version: "0.1.0",
    });
  });

  it("defaults to the repository folders and the development database container", () => {
    const environment = readOperationsEnvironment(
      { DATABASE_URL: URL_TEXT, LIFEOS_VERSION: "0.1.0" },
      ROOT,
      "UTC",
    );
    expect(environment).toMatchObject({
      backupsFolder: join(ROOT, "backups"),
      overridesFolder: null,
      backupMinute: 3 * 60 + 30,
      client: "development",
    });
  });

  it("refuses a missing database and a wrong backup time", () => {
    expect(() => readOperationsEnvironment({}, ROOT, "UTC")).toThrow(
      "DATABASE_URL must be set",
    );
    expect(() =>
      readOperationsEnvironment(
        {
          DATABASE_URL: URL_TEXT,
          BACKUP_TIME: "3h30",
          LIFEOS_VERSION: "1.0.0",
        },
        ROOT,
        "UTC",
      ),
    ).toThrow("BACKUP_TIME must be a 24-hour time such as 03:30");
  });
});

describe("the PostgreSQL programs", () => {
  it("run in the stack with the connection in the environment, never in the arguments", () => {
    const invocation = localPostgresClient(URL_TEXT).invocation(
      "pg_dump",
      "lifeos",
      ["--no-owner"],
      { readOnly: true },
    );
    expect(invocation.file).toBe("pg_dump");
    expect(invocation.args).toEqual(["--no-owner", "--dbname", "lifeos"]);
    expect(invocation.env).toMatchObject({
      PGHOST: "postgres",
      PGPORT: "5432",
      PGUSER: "lifeos",
      PGPASSWORD: "s@cret",
      PGOPTIONS: "-c default_transaction_read_only=on",
    });
    expect(invocation.args.join(" ")).not.toContain("cret");
  });

  it("run in the development container through Docker Compose", () => {
    const invocation = developmentPostgresClient(URL_TEXT, ROOT).invocation(
      "psql",
      "lifeos_test",
      ["--quiet"],
    );
    expect(invocation.file).toBe("docker");
    expect(invocation.args).toEqual([
      "compose",
      "-f",
      join(ROOT, "infra", "compose.dev.yaml"),
      "--env-file",
      join(ROOT, ".env"),
      "exec",
      "-T",
      "postgres",
      "psql",
      "--username",
      "lifeos",
      "--quiet",
      "--dbname",
      "lifeos_test",
    ]);
  });
});

describe("the command line of the operations", () => {
  it("separates the arguments from the known options and refuses others", () => {
    expect(
      parseArguments(
        ["backup.sql.gz", "lifeos", PRODUCTION_FLAG],
        [PRODUCTION_FLAG],
      ),
    ).toEqual({
      positional: ["backup.sql.gz", "lifeos"],
      flags: new Set([PRODUCTION_FLAG]),
    });
    expect(() => parseArguments(["--force"], [PRODUCTION_FLAG])).toThrow(
      "Unknown option --force",
    );
  });

  it("refuses to restore over a database that is not a test one without the production option", () => {
    expect(restoreRefusal("lifeos_test", false)).toBeNull();
    expect(restoreRefusal("lifeos", true)).toBeNull();
    expect(restoreRefusal("lifeos", false)).toBe(
      "The restore refuses lifeos: its name does not end with _test. Add --production to replace it, after a backup of it is taken.",
    );
  });

  it("writes sizes, local times and export names", () => {
    expect(sizeText(2048)).toBe("2 kB");
    expect(sizeText(3_250_000)).toBe("3.1 MB");
    expect(
      localTimeText(new Date("2026-11-24T02:30:00Z"), "Europe/Brussels"),
    ).toBe("2026-11-24 03:30");
    expect(exportFileName("lifeos", new Date("2026-11-24T20:15:00.123Z"))).toBe(
      "lifeos-export-2026-11-24T20-15-00Z.sql.gz",
    );
  });
});
