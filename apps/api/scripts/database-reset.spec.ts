import { describe, expect, it } from "vitest";
import {
  BAD_PORT_ADDRESS,
  NAMELESS_ADDRESS,
  addressFreeFailureOf,
} from "../test/database-address-leaks.ts";
import {
  confirmationQuestion,
  isConfirmed,
  planDatabaseReset,
  quotedIdentifier,
} from "./database-reset.ts";

const DEVELOPMENT_URL = "postgresql://lifeos:secret@127.0.0.1:5432/lifeos";

describe("planDatabaseReset", () => {
  it("names the database and the administrative connection", () => {
    expect(planDatabaseReset({ DATABASE_URL: DEVELOPMENT_URL })).toEqual({
      databaseName: "lifeos",
      databaseUrl: DEVELOPMENT_URL,
      administrativeUrl: "postgresql://lifeos:secret@127.0.0.1:5432/postgres",
    });
  });

  it("refuses to run without a database URL", () => {
    expect(() => planDatabaseReset({})).toThrow(
      "DATABASE_URL must be set in the root .env file",
    );
    expect(() => planDatabaseReset({ DATABASE_URL: "  " })).toThrow(
      "DATABASE_URL must be set",
    );
  });

  it("refuses to run in production", () => {
    expect(() =>
      planDatabaseReset({
        DATABASE_URL: DEVELOPMENT_URL,
        NODE_ENV: "production",
      }),
    ).toThrow("refuses to run when NODE_ENV is production");
  });

  it("refuses to drop the administrative database", () => {
    expect(() =>
      planDatabaseReset({
        DATABASE_URL: "postgresql://lifeos:secret@127.0.0.1:5432/postgres",
      }),
    ).toThrow("refuses to drop the administrative database postgres");
  });
});

describe("the confirmation", () => {
  it("names the database it is about to drop", () => {
    expect(confirmationQuestion("lifeos")).toContain('"lifeos"');
  });

  it("is given only by typing the database name", () => {
    expect(isConfirmed("lifeos", "lifeos")).toBe(true);
    expect(isConfirmed("  lifeos \n", "lifeos")).toBe(true);
    expect(isConfirmed("", "lifeos")).toBe(false);
    expect(isConfirmed("y", "lifeos")).toBe(false);
    expect(isConfirmed("yes", "lifeos")).toBe(false);
    expect(isConfirmed("LIFEOS", "lifeos")).toBe(false);
  });
});

describe("quotedIdentifier", () => {
  it("quotes a name for SQL and doubles embedded quotes", () => {
    expect(quotedIdentifier("lifeos")).toBe('"lifeos"');
    expect(quotedIdentifier('life"os')).toBe('"life""os"');
  });
});

describe("planDatabaseReset with an address that cannot be used", () => {
  it.each([
    [
      "an address without a database name",
      NAMELESS_ADDRESS,
      "DATABASE_URL does not name a database",
    ],
    [
      "an invalid port",
      BAD_PORT_ADDRESS,
      "DATABASE_URL is not a valid database address",
    ],
  ])("refuses %s without showing the address", (_case, address, message) => {
    const error = addressFreeFailureOf(
      () => planDatabaseReset({ DATABASE_URL: address }),
      address,
    );
    expect(error.message).toBe(message);
  });
});
