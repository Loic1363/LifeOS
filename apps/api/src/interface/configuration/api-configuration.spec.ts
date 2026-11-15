import { describe, expect, it } from "vitest";
import { loadApiConfiguration } from "./api-configuration.js";

const DATABASE_URL = "postgresql://lifeos:secret@127.0.0.1:5432/lifeos";

describe("loadApiConfiguration", () => {
  it("reads the port and the database URL from the environment", () => {
    const configuration = loadApiConfiguration({
      API_PORT: "3000",
      DATABASE_URL,
    });

    expect(configuration).toEqual({ port: 3000, databaseUrl: DATABASE_URL });
  });

  it("rejects an environment without a database URL", () => {
    expect(() => loadApiConfiguration({ API_PORT: "3000" })).toThrow(
      "DATABASE_URL must be set in the environment",
    );
  });

  it("rejects a port that is not a valid TCP port", () => {
    expect(() =>
      loadApiConfiguration({ API_PORT: "70000", DATABASE_URL }),
    ).toThrow("API_PORT must be an integer between 1 and 65535");
  });
});
