import type { GarminDay } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  emptyGarminDay,
  garminNight,
} from "../../../../../test/fake-garmin-api";
import { addDays } from "../../../../data";
import { wordingOf } from "../../../../style";
import {
  comparedShares,
  differenceTextOf,
  judgementOf,
  sharesOfNight,
  stageComparisonOf,
} from "./stage-comparison";

const TODAY = "2026-11-18";
const english = wordingOf("en");
const french = wordingOf("fr");

const LAST_NIGHT = {
  deepSeconds: 6000,
  remSeconds: 6120,
  lightSeconds: 13_800,
  awakeSeconds: 600,
};

function night(
  back: number,
  stages: Parameters<typeof garminNight>[0] | null = {},
): GarminDay {
  const date = addDays(TODAY, -back);
  return {
    ...emptyGarminDay(date),
    sleep: stages === null ? null : garminNight(stages),
  };
}

function history(
  count: number,
  last: Parameters<typeof garminNight>[0] | null = LAST_NIGHT,
): readonly GarminDay[] {
  return Array.from({ length: count }, (_, index) => {
    const back = count - 1 - index;
    return back === 0 ? night(0, last) : night(back);
  });
}

const rowsOf = (
  days: readonly GarminDay[],
  period: "previous" | "week" | "month",
  wording = english,
) => stageComparisonOf(days, TODAY, TODAY, period, wording);

describe("the share of each stage", () => {
  it("is the stage's part of the four stages of the night, awake included", () => {
    const shares = sharesOfNight(night(0, LAST_NIGHT));

    expect(
      [...(shares?.entries() ?? [])].map(([stage, { share }]) => [
        stage,
        Math.round(share * 10) / 10,
      ]),
    ).toEqual([
      ["deep", 22.6],
      ["rem", 23.1],
      ["light", 52],
      ["awake", 2.3],
    ]);
    expect(sharesOfNight(night(0, null))).toBeNull();
  });

  it("averages the nightly shares and durations over 7 and 30 nights up to the chosen night", () => {
    const shares = comparedShares(history(40), TODAY);

    expect(Math.round((shares.week?.shares.get("deep")?.share ?? 0) * 10)).toBe(
      207,
    );
    expect(Math.round(shares.week?.shares.get("deep")?.seconds ?? 0)).toBe(
      5486,
    );
    expect(
      Math.round((shares.month?.shares.get("deep")?.share ?? 0) * 10),
    ).toBe(204);
    expect(shares.previous?.shares.get("deep")?.seconds).toBe(5400);
  });
});

describe("the judgement of a difference", () => {
  it("prefers more deep sleep and REM, less time awake, and does not judge light sleep", () => {
    expect(
      [3, -2, 0].map((points) => [
        judgementOf("deep", points),
        judgementOf("rem", points),
        judgementOf("light", points),
        judgementOf("awake", points),
      ]),
    ).toEqual([
      ["better", "better", "plain", "worse"],
      ["worse", "worse", "plain", "better"],
      ["even", "even", "plain", "even"],
    ]);
  });

  it("writes the points with a sign, and equal as =", () => {
    expect(
      [2, -1, 0].map((points) => differenceTextOf(points, english)),
    ).toEqual(["+2", "−1", "="]);
  });
});

describe("stageComparisonOf", () => {
  it("compares each stage with the previous night", () => {
    const { rows } = rowsOf(history(10), "previous");

    expect(
      rows.map(({ label, valueText, detail, compared }) => [
        label,
        valueText,
        detail,
        compared?.differenceText,
        compared?.judgement,
      ]),
    ).toEqual([
      ["Deep", "23%", "1 h 40", "+3", "better"],
      ["REM", "23%", "1 h 42", "=", "even"],
      ["Light", "52%", "3 h 50", "−2", "plain"],
      ["Awake", "2%", "10 min", "=", "even"],
    ]);
    expect(rows[0]?.reading.join(" ")).toBe(
      "Prev 20% (1 h 30) → last 23% (1 h 40)",
    );
  });

  it("reads the 7-night and 30-night averages with their durations", () => {
    const days = history(40);

    expect(rowsOf(days, "week").rows[0]?.reading.join(" ")).toBe(
      "7 n 21% (1 h 31) → last 23% (1 h 40)",
    );
    expect(rowsOf(days, "month").rows[0]?.reading.join(" ")).toBe(
      "30 n 20% (1 h 30) → last 23% (1 h 40)",
    );
  });

  it("names the recorded nights a period covers when some are missing, and averages only those", () => {
    const days = history(10).map((day) =>
      day.date === addDays(TODAY, -3) ? night(3, null) : day,
    );
    const shares = comparedShares(days, TODAY);
    const { rows } = rowsOf(days, "week");

    expect(shares.week?.nights).toBe(6);
    expect(shares.month?.nights).toBe(9);
    expect(rows[0]?.reading.join(" ")).toBe(
      "6 n 21% (1 h 32) → last 23% (1 h 40)",
    );
    expect(rows[0]?.compared?.differenceText).toBe("+2");
    expect(rowsOf(days, "month").rows[0]?.reading[0]).toBe("9 n 21% (1 h 31)");
    expect(rowsOf(history(10), "week").rows[0]?.reading[0]).toBe(
      "7 n 21% (1 h 31)",
    );
    expect(rowsOf(days, "week", french).rows[0]?.reading[0]).toMatch(
      /^6 n 21\s%/,
    );
  });

  it("judges more time awake as worse", () => {
    const { rows } = rowsOf(
      history(10, { ...LAST_NIGHT, awakeSeconds: 2400 }),
      "previous",
    );

    expect(rows[3]?.compared).toMatchObject({
      differenceText: "+6",
      judgement: "worse",
    });
  });

  it("leaves out the comparison when the previous night is missing", () => {
    const days = [night(2), night(1, null), night(0, LAST_NIGHT)];
    const { rows } = rowsOf(days, "previous");

    expect(rows[0]?.compared).toBeNull();
    expect(rows[0]?.reading.join(" ")).toBe("Prev – → last 23% (1 h 40)");
  });

  it("keeps one scale for the four stages and every period, from 0 to the next 10 % above the highest, at least 70 %", () => {
    expect(rowsOf(history(10), "week").scaleTop).toBe(70);
    const long = history(10, {
      ...LAST_NIGHT,
      lightSeconds: 40_000,
    });
    expect(rowsOf(long, "week").scaleTop).toBe(80);
    expect(rowsOf(long, "previous").scaleTop).toBe(80);
  });

  it("speaks French", () => {
    const { rows } = rowsOf(history(10), "week", french);

    expect(rows.map(({ label }) => label)).toEqual([
      "Profond",
      "Paradoxal",
      "Léger",
      "Éveil",
    ]);
    expect(rows[0]?.reading.join(" ")).toMatch(
      /^7 n 21\s%\s\(1\sh\s31\) → nuit 23\s%\s\(1\sh\s40\)$/,
    );
  });
});
