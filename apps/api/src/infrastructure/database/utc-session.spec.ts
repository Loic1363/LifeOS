import { describe, expect, it } from "vitest";
import {
  BAD_PORT_ADDRESS,
  NAMELESS_ADDRESS,
  addressFreeFailureOf,
} from "../../../test/database-address-leaks.js";
import {
  UTC_SESSION_OPTION,
  parseDatabaseUrl,
  withUtcSession,
} from "./utc-session.js";

const URL_TEXT = "postgresql://lifeos:s%40cret@postgres:5432/lifeos";

function optionsOf(databaseUrl: string): string | null {
  return new URL(databaseUrl).searchParams.get("options");
}

describe("the UTC session of a database address", () => {
  it("asks PostgreSQL for the UTC time zone when the session starts", () => {
    const address = withUtcSession(URL_TEXT);
    expect(optionsOf(address)).toBe("-c TimeZone=UTC");
    expect(UTC_SESSION_OPTION).toBe("-c TimeZone=UTC");
  });

  it("keeps the user, the password, the host, the port and the database", () => {
    const address = new URL(withUtcSession(URL_TEXT));
    expect(address.username).toBe("lifeos");
    expect(address.password).toBe("s%40cret");
    expect(address.host).toBe("postgres:5432");
    expect(address.pathname).toBe("/lifeos");
  });

  it("writes the space of the option as %20, which every client reads", () => {
    expect(withUtcSession(URL_TEXT)).toBe(
      `${URL_TEXT}?options=-c%20TimeZone%3DUTC`,
    );
  });

  it("keeps the other parameters and the options already present, the time zone last", () => {
    const address = withUtcSession(
      `${URL_TEXT}?sslmode=disable&options=-c%20statement_timeout%3D5000`,
    );
    expect(new URL(address).searchParams.get("sslmode")).toBe("disable");
    expect(optionsOf(address)).toBe(
      "-c statement_timeout=5000 -c TimeZone=UTC",
    );
  });

  it("wins over a time zone asked earlier in the options", () => {
    const address = withUtcSession(
      `${URL_TEXT}?options=-c%20TimeZone%3DEurope%2FBrussels`,
    );
    expect(optionsOf(address)).toBe(
      "-c TimeZone=Europe/Brussels -c TimeZone=UTC",
    );
  });

  it("changes nothing when the address already asks for it", () => {
    const once = withUtcSession(URL_TEXT);
    expect(withUtcSession(once)).toBe(once);
  });
});

describe("parsing a database address", () => {
  it("gives the parts of a valid address, encoded characters, port and options kept", () => {
    const url = parseDatabaseUrl(`${URL_TEXT}?sslmode=disable`);
    expect(url.username).toBe("lifeos");
    expect(url.password).toBe("s%40cret");
    expect(url.hostname).toBe("postgres");
    expect(url.port).toBe("5432");
    expect(url.pathname).toBe("/lifeos");
    expect(url.searchParams.get("sslmode")).toBe("disable");
  });

  it("accepts an address without a database name, which it leaves to its callers", () => {
    expect(parseDatabaseUrl(NAMELESS_ADDRESS).pathname).toBe("");
    expect(optionsOf(withUtcSession(NAMELESS_ADDRESS))).toBe("-c TimeZone=UTC");
  });

  it.each([
    ["parseDatabaseUrl", parseDatabaseUrl],
    ["withUtcSession", withUtcSession],
  ])(
    "%s refuses an invalid port without showing the address",
    (_name, parse) => {
      const error = addressFreeFailureOf(
        () => parse(BAD_PORT_ADDRESS),
        BAD_PORT_ADDRESS,
      );
      expect(error.message).toBe(
        "DATABASE_URL is not a valid database address",
      );
    },
  );
});
