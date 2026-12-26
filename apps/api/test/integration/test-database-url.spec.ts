import { describe, expect, it } from "vitest";
import {
  BAD_PORT_ADDRESS,
  NAMELESS_ADDRESS,
  addressFreeFailureOf,
} from "../database-address-leaks.js";
import {
  databaseNameOf,
  requireTestDatabaseUrl,
  resolveTestDatabaseUrl,
  withDatabaseName,
} from "./test-database-url.js";

const DEVELOPMENT_URL = "postgresql://lifeos:secret@127.0.0.1:5432/lifeos";

describe("resolveTestDatabaseUrl", () => {
  it("points at the development database name followed by _test", () => {
    expect(resolveTestDatabaseUrl(DEVELOPMENT_URL)).toBe(
      "postgresql://lifeos:secret@127.0.0.1:5432/lifeos_test",
    );
  });

  it("keeps the host, the port and the credentials of the development URL", () => {
    const resolved = new URL(
      resolveTestDatabaseUrl("postgresql://user:pass@db.local:6543/production"),
    );

    expect(resolved.host).toBe("db.local:6543");
    expect(resolved.username).toBe("user");
    expect(resolved.pathname).toBe("/production_test");
  });

  it("refuses to run without DATABASE_URL", () => {
    expect(() => resolveTestDatabaseUrl(undefined)).toThrow(
      "DATABASE_URL must be set in the root .env file to run integration tests",
    );
    expect(() => resolveTestDatabaseUrl("")).toThrow();
  });

  it("refuses a development URL that already ends with _test", () => {
    expect(() =>
      resolveTestDatabaseUrl("postgresql://lifeos@127.0.0.1:5432/lifeos_test"),
    ).toThrow(
      "DATABASE_URL already points at lifeos_test: the development database must not end with _test",
    );
  });

  it("refuses a URL that does not name a database", () => {
    expect(() =>
      resolveTestDatabaseUrl("postgresql://lifeos@127.0.0.1:5432"),
    ).toThrow(/^DATABASE_URL does not name a database$/);
  });
});

describe("requireTestDatabaseUrl", () => {
  it("accepts a database whose name ends with _test", () => {
    const testUrl = resolveTestDatabaseUrl(DEVELOPMENT_URL);

    expect(requireTestDatabaseUrl(testUrl)).toBe(testUrl);
  });

  it("refuses the development database", () => {
    expect(() => requireTestDatabaseUrl(DEVELOPMENT_URL)).toThrow(
      "Integration tests refuse to run against lifeos: the database name must end with _test",
    );
  });

  it("refuses a database whose name only contains test", () => {
    expect(() =>
      requireTestDatabaseUrl("postgresql://lifeos@127.0.0.1:5432/test_lifeos"),
    ).toThrow("must end with _test");
  });

  it("refuses an empty environment", () => {
    expect(() => requireTestDatabaseUrl(undefined)).toThrow(
      "DATABASE_URL is not set for the integration test run",
    );
  });
});

describe("reading and replacing the database name", () => {
  it("reads the name out of a URL", () => {
    expect(databaseNameOf(DEVELOPMENT_URL)).toBe("lifeos");
  });

  it("replaces the name and leaves the rest of the URL alone", () => {
    expect(withDatabaseName(DEVELOPMENT_URL, "postgres")).toBe(
      "postgresql://lifeos:secret@127.0.0.1:5432/postgres",
    );
  });
});

describe("addresses that cannot be used", () => {
  const nameless: readonly [string, (address: string) => unknown][] = [
    ["databaseNameOf", databaseNameOf],
    ["resolveTestDatabaseUrl", resolveTestDatabaseUrl],
    ["requireTestDatabaseUrl", requireTestDatabaseUrl],
  ];
  const parsing: readonly [string, (address: string) => unknown][] = [
    ...nameless,
    ["withDatabaseName", (address) => withDatabaseName(address, "lifeos")],
  ];

  it.each(nameless)(
    "%s refuses an address without a database name without showing it",
    (_name, use) => {
      const error = addressFreeFailureOf(
        () => use(NAMELESS_ADDRESS),
        NAMELESS_ADDRESS,
      );
      expect(error.message).toBe("DATABASE_URL does not name a database");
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

  it("gives a name to an address that has none", () => {
    expect(withDatabaseName(NAMELESS_ADDRESS, "lifeos_test")).toBe(
      `${NAMELESS_ADDRESS}/lifeos_test`,
    );
  });

  it("keeps encoded characters, the port and the options of a valid address", () => {
    const address =
      "postgresql://life%20os:s%40cret@db.local:6543/lifeos?sslmode=disable";
    expect(databaseNameOf(address)).toBe("lifeos");
    expect(resolveTestDatabaseUrl(address)).toBe(
      "postgresql://life%20os:s%40cret@db.local:6543/lifeos_test?sslmode=disable",
    );
  });
});
