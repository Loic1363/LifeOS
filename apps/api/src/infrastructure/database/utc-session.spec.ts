import { describe, expect, it } from "vitest";
import { UTC_SESSION_OPTION, withUtcSession } from "./utc-session.js";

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
