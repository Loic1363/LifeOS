import { describe, expect, it } from "vitest";
import {
  type InstantsSettlement,
  UNSETTLED_INSTANTS_MESSAGE,
  UnsettledInstants,
  requireSettledInstants,
} from "./settled-instants.js";

function probeAnswering(settlement: InstantsSettlement) {
  return { settlement: () => Promise.resolve(settlement) };
}

describe("the requirement of settled instants", () => {
  it("passes when the decision is recorded", async () => {
    await expect(
      requireSettledInstants(probeAnswering("settled")),
    ).resolves.toBe("settled");
  });

  it("refuses a database read without a recorded decision and says where to look", async () => {
    const refusal = requireSettledInstants(probeAnswering("unsettled"));
    await expect(refusal).rejects.toBeInstanceOf(UnsettledInstants);
    await expect(refusal).rejects.toThrow(UNSETTLED_INSTANTS_MESSAGE);
    expect(UNSETTLED_INSTANTS_MESSAGE).toContain("the migrate service");
  });

  it("does not refuse a database that could not be read", async () => {
    await expect(
      requireSettledInstants(probeAnswering("unreadable")),
    ).resolves.toBe("unreadable");
  });
});
