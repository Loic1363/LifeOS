import { describe, expect, it } from "vitest";
import { FakeDatabaseProbe } from "../../../test/fake-database-probe.js";
import { CheckHealth } from "./check-health.js";

describe("CheckHealth", () => {
  it("reports the database as reachable when the probe reaches it", async () => {
    const checkHealth = new CheckHealth(new FakeDatabaseProbe(true));

    await expect(checkHealth.execute()).resolves.toEqual({
      databaseReachable: true,
    });
  });

  it("reports the database as unreachable when the probe cannot reach it", async () => {
    const checkHealth = new CheckHealth(new FakeDatabaseProbe(false));

    await expect(checkHealth.execute()).resolves.toEqual({
      databaseReachable: false,
    });
  });
});
