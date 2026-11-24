import { describe, expect, it } from "vitest";
import { nameCaseOf, probeNameOf, swappedCase } from "./name-case.js";

describe("the case of names on a drive", () => {
  it("swaps the case of every letter of a name", () => {
    expect(swappedCase("Photos 2026.jpg")).toBe("pHOTOS 2026.JPG");
    expect(swappedCase("Élan")).toBe("éLAN");
    expect(swappedCase("2026")).toBe("2026");
  });

  it("probes with the first name that has a letter", () => {
    expect(probeNameOf(["2026", "_", "Photos", "Documents"])).toBe("Photos");
    expect(probeNameOf(["2026", "_"])).toBeNull();
    expect(probeNameOf([])).toBeNull();
  });

  it("ignores case when the swapped name opens the same entry without being listed", () => {
    expect(nameCaseOf({ swappedOpens: true, swappedListed: false })).toBe(
      "ignored",
    );
  });

  it("respects case when the swapped name opens nothing, or another listed entry", () => {
    expect(nameCaseOf({ swappedOpens: false, swappedListed: false })).toBe(
      "significant",
    );
    expect(nameCaseOf({ swappedOpens: true, swappedListed: true })).toBe(
      "significant",
    );
  });
});
