import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BAD_PORT_ADDRESS,
  NAMELESS_ADDRESS,
  addressFreeFailureOf,
} from "../test/database-address-leaks.ts";
import {
  announceDatabaseTarget,
  announcePrismaTarget,
  databaseTargetLine,
  databaseTargetOf,
  prismaCommandReachesDatabase,
} from "./database-target.ts";

const SCRATCH_URL =
  "postgresql://lifeos:scratch-secret@127.0.0.1:5433/lifeos43_test";

function printedBy(announce: (print: (line: string) => void) => void) {
  const lines: string[] = [];
  announce((line) => lines.push(line));
  return lines;
}

describe("the database target", () => {
  it("is the host with its port and the database name", () => {
    expect(databaseTargetOf(SCRATCH_URL)).toEqual({
      host: "127.0.0.1:5433",
      database: "lifeos43_test",
    });
  });

  it("names the PostgreSQL port when the address leaves it out", () => {
    expect(databaseTargetOf("postgresql://lifeos@db.example/lifeos")).toEqual({
      host: "db.example:5432",
      database: "lifeos",
    });
  });

  it("ignores the connection options of the address", () => {
    expect(
      databaseTargetOf(`${SCRATCH_URL}?options=-c%20TimeZone%3DUTC`),
    ).toEqual({ host: "127.0.0.1:5433", database: "lifeos43_test" });
  });

  it("refuses an address without a database or that is not an address, without quoting it", () => {
    expect(() =>
      databaseTargetOf("postgresql://lifeos:scratch-secret@127.0.0.1:5433"),
    ).toThrow("DATABASE_URL must name a host and a database");
    expect(() => databaseTargetOf("scratch-secret not an address")).toThrow(
      /^DATABASE_URL is not a valid database address$/,
    );
  });
});

describe("the target line", () => {
  it("gives the host and the database name", () => {
    expect(databaseTargetLine(SCRATCH_URL)).toBe(
      "Database target: host 127.0.0.1:5433, database lifeos43_test",
    );
  });

  it("never holds the user or the password", () => {
    const line = databaseTargetLine(SCRATCH_URL);

    expect(line).not.toContain("scratch-secret");
    expect(line).not.toContain("lifeos:");
    expect(line).not.toContain("@");
  });
});

describe("announcing the target", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("prints the target line", () => {
    expect(
      printedBy((print) => {
        announceDatabaseTarget(SCRATCH_URL, print);
      }),
    ).toEqual(["Database target: host 127.0.0.1:5433, database lifeos43_test"]);
  });

  it("prints on the standard output unless told otherwise", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

    announceDatabaseTarget(SCRATCH_URL);

    expect(log.mock.calls).toEqual([
      ["Database target: host 127.0.0.1:5433, database lifeos43_test"],
    ]);
  });
});

describe("announcing the target of a Prisma command", () => {
  it.each([
    [["migrate", "deploy"]],
    [["migrate", "dev", "--name", "generate"]],
    [["migrate", "reset"]],
    [["migrate", "status"]],
    [["db", "push"]],
    [["db", "execute", "--file", "change.sql"]],
    [["--schema", "prisma/schema.prisma", "generate"]],
    [[]],
  ])("prints the target line for %j", (prismaArguments) => {
    expect(prismaCommandReachesDatabase(prismaArguments)).toBe(true);
    expect(
      printedBy((print) => {
        announcePrismaTarget(SCRATCH_URL, prismaArguments, print);
      }),
    ).toEqual(["Database target: host 127.0.0.1:5433, database lifeos43_test"]);
  });

  it("stays silent for generate, which reaches no database", () => {
    expect(prismaCommandReachesDatabase(["generate"])).toBe(false);
    expect(
      printedBy((print) => {
        announcePrismaTarget(SCRATCH_URL, ["generate"], print);
      }),
    ).toEqual([]);
  });
});

describe("addresses that cannot be used", () => {
  const silent = (): void => undefined;
  const parsing: readonly [string, (address: string) => unknown][] = [
    ["databaseTargetOf", databaseTargetOf],
    ["databaseTargetLine", databaseTargetLine],
    [
      "announceDatabaseTarget",
      (address) => {
        announceDatabaseTarget(address, silent);
      },
    ],
    [
      "announcePrismaTarget",
      (address) => {
        announcePrismaTarget(address, ["migrate", "deploy"], silent);
      },
    ],
  ];

  it.each(parsing)(
    "%s refuses an address without a database name without showing it",
    (_name, use) => {
      const error = addressFreeFailureOf(
        () => use(NAMELESS_ADDRESS),
        NAMELESS_ADDRESS,
      );
      expect(error.message).toBe(
        "DATABASE_URL must name a host and a database",
      );
    },
  );

  it.each(parsing)(
    "%s refuses an invalid port without showing the address",
    (_name, use) => {
      const error = addressFreeFailureOf(
        () => use(BAD_PORT_ADDRESS),
        BAD_PORT_ADDRESS,
      );
      expect(error.message).toBe(
        "DATABASE_URL is not a valid database address",
      );
    },
  );

  it("decodes an encoded database name", () => {
    expect(
      databaseTargetOf("postgresql://lifeos@127.0.0.1:5433/life%5Fos"),
    ).toEqual({ host: "127.0.0.1:5433", database: "life_os" });
  });
});
