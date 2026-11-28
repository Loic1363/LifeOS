import { describe, expect, it } from "vitest";
import {
  type InstantsSettlement,
  UNSETTLED_INSTANTS_MESSAGE,
} from "../../application/instants/settled-instants.js";
import { guardSettledInstants, guardsInstants } from "./instants-guard.js";

const DATABASE_URL = "postgresql://lifeos:secret@127.0.0.1:5432/lifeos";
const PRODUCTION = { NODE_ENV: "production", API_PORT: "3000", DATABASE_URL };

function openerAnswering(settlement: InstantsSettlement) {
  const calls = { opened: [] as string[], closed: 0 };
  return {
    calls,
    open: (databaseUrl: string) => {
      calls.opened.push(databaseUrl);
      return {
        probe: { settlement: () => Promise.resolve(settlement) },
        close: () => {
          calls.closed += 1;
          return Promise.resolve();
        },
      };
    },
  };
}

describe("the guard of settled instants at the start of the API", () => {
  it("applies to the production image only", () => {
    expect(guardsInstants({ NODE_ENV: "production" })).toBe(true);
    expect(guardsInstants({ NODE_ENV: "development" })).toBe(false);
    expect(guardsInstants({})).toBe(false);
  });

  it("does not open the database outside production", async () => {
    const { calls, open } = openerAnswering("unsettled");
    await expect(
      guardSettledInstants({ API_PORT: "4000", DATABASE_URL }, open),
    ).resolves.toBe("not-guarded");
    expect(calls).toEqual({ opened: [], closed: 0 });
  });

  it("lets the API start in production when the decision is recorded", async () => {
    const { calls, open } = openerAnswering("settled");
    await expect(guardSettledInstants(PRODUCTION, open)).resolves.toBe(
      "settled",
    );
    expect(calls).toEqual({ opened: [DATABASE_URL], closed: 1 });
  });

  it("refuses to start in production when it read that no decision is recorded, and closes its connection", async () => {
    const { calls, open } = openerAnswering("unsettled");
    await expect(guardSettledInstants(PRODUCTION, open)).rejects.toThrow(
      UNSETTLED_INSTANTS_MESSAGE,
    );
    expect(calls.closed).toBe(1);
  });

  it("lets the API start in production when the database could not be reached", async () => {
    const { calls, open } = openerAnswering("unreadable");
    await expect(guardSettledInstants(PRODUCTION, open)).resolves.toBe(
      "unreadable",
    );
    expect(calls.closed).toBe(1);
  });

  it("is not stopped by a connection that cannot be closed", async () => {
    await expect(
      guardSettledInstants(PRODUCTION, () => ({
        probe: { settlement: () => Promise.resolve("unreadable" as const) },
        close: () => Promise.reject(new Error("never opened")),
      })),
    ).resolves.toBe("unreadable");
  });
});
