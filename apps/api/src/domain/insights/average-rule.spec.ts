import { describe, expect, it } from "vitest";
import {
  dailySeries,
  repeated,
  withLastInProgress,
} from "../../../test/insight-series.js";
import { averageFacts, positionAgainst } from "./average-rule.js";

describe("positionAgainst", () => {
  it("is in line within five percent of the average", () => {
    expect(positionAgainst(60, 60)).toBe("inLine");
    expect(positionAgainst(63, 60)).toBe("inLine");
    expect(positionAgainst(57, 60)).toBe("inLine");
  });

  it("is above or below beyond five percent", () => {
    expect(positionAgainst(63.1, 60)).toBe("above");
    expect(positionAgainst(56.9, 60)).toBe("below");
  });

  it("is in line with an average of zero only at zero", () => {
    expect(positionAgainst(0, 0)).toBe("inLine");
    expect(positionAgainst(1, 0)).toBe("above");
  });
});

describe("averageFacts", () => {
  it("compares the latest value with the average of the values it has", () => {
    const series = dailySeries([58, 62, 58, 62, 58, 62, 58, 62]);

    expect(averageFacts(series)).toEqual([
      {
        rule: "average",
        point: series.at(-1),
        tone: "neutral",
        position: "inLine",
        average: 60,
        periods: 8,
      },
    ]);
  });

  it("uses the last thirty values only", () => {
    const series = dailySeries([...repeated(100, 10), ...repeated(60, 29), 50]);

    expect(averageFacts(series)[0]).toMatchObject({
      position: "below",
      average: (29 * 60 + 50) / 30,
      periods: 30,
    });
  });

  it("is about the last finished period", () => {
    const series = withLastInProgress(dailySeries([...repeated(60, 8), 5]));

    expect(averageFacts(series)[0]).toMatchObject({
      point: series.at(-2),
      position: "inLine",
      average: 60,
      periods: 8,
    });
  });

  it("has nothing without a value", () => {
    expect(averageFacts([])).toEqual([]);
  });
});
