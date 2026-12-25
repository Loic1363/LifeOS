import type { GarminDay } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  emptyGarminDay,
  garminNight,
} from "../../../../../test/fake-garmin-api";
import { addDays } from "../../../../data";
import { wordingOf } from "../../../../style";
import { placedArcsOf } from "../../../../ui";
import { ringOf, stageRowsOf, versusOf } from "./stage-figures";

const TODAY = "2026-11-18";
const english = wordingOf("en");
const french = wordingOf("fr");

function night(
  back: number,
  overrides: Parameters<typeof garminNight>[0] | null = {},
): GarminDay {
  const date = addDays(TODAY, -back);
  return {
    ...emptyGarminDay(date),
    sleep:
      overrides === null
        ? null
        : garminNight({
            startLocal: `${addDays(date, -1)}T22:45:00`,
            endLocal: `${date}T06:19:00`,
            ...overrides,
          }),
  };
}

const STAGES_OF_A_NIGHT = {
  deepSeconds: 3600,
  remSeconds: 3600,
  lightSeconds: 10_800,
  awakeSeconds: 0,
};

describe("the ring of the night", () => {
  it("draws the four stages in order, deep, REM, light, awake, each by its share of the night", () => {
    const ring = ringOf([night(0)], [night(0)], TODAY, english);

    expect(
      ring.arcs.map(({ stage, share, shareText }) => [
        stage,
        Math.round(share * 10) / 10,
        shareText,
      ]),
    ).toEqual([
      ["deep", 20.4, "20%"],
      ["rem", 23.1, "23%"],
      ["light", 54.3, "54%"],
      ["awake", 2.3, "2%"],
    ]);
    expect(ring.arcs[0]).toMatchObject({
      title: "Deep",
      valueText: "1 h 30 min",
      spoken: "Deep 1 h 30 min (20%)",
    });
    expect(ring.label).toBe(
      "Stages of the night: Deep 1 h 30 min (20%), REM 1 h 42 min (23%), Light 4 h (54%), Awake 10 min (2%)",
    );
  });

  it("places the arcs clockwise from the top, one after another, and leaves out a stage with no time, such as a night with no awake time", () => {
    const ring = ringOf(
      [night(0, STAGES_OF_A_NIGHT)],
      [night(0, STAGES_OF_A_NIGHT)],
      TODAY,
      english,
    );
    const placed = placedArcsOf(ring.arcs);

    expect(
      placed.map(({ stage, start, length }) => [stage, start, length]),
    ).toEqual([
      ["deep", 0, 0.2],
      ["rem", 0.2, 0.2],
      ["light", 0.4, 0.6],
    ]);
  });

  it("gives the deep sleep in its centre, its share, a best in grey and green, and its records in the box", () => {
    const history = [
      night(3, { deepSeconds: 3000 }),
      night(2, { deepSeconds: 3000 }),
      night(1, { deepSeconds: 3000 }),
      night(0, { deepSeconds: 5100 }),
    ];
    const ring = ringOf(history, history, TODAY, english);

    expect(ring.slots).toEqual([
      { value: "1", unit: "h" },
      { value: "25", unit: "" },
    ]);
    expect(ring.note).toBe("deep · 19%");
    expect(ring.best).toBe("Best in 4 nights");
    expect(ring.line).toBe("19% of the night");
    expect(ring.box).toEqual({
      lead: "Last 4 nights",
      value: "Avg 59 min · 4 n",
      detail: "Longest 1 h 25 min, Wed 18 Nov · Shortest 50 min, Sun 15 Nov",
    });
  });

  it("is empty for a night not recorded", () => {
    const ring = ringOf([night(0, null)], [night(0, null)], TODAY, english);

    expect(ring.arcs).toEqual([]);
    expect(ring.slots).toEqual([{ value: "–", unit: "" }]);
    expect(ring.note).toBeUndefined();
    expect(ring.best).toBeUndefined();
  });
});

describe("the difference with the 30-night average share", () => {
  it("is green when better, coral when worse and grey for light and when equal: more REM and less time awake are better", () => {
    expect(versusOf("rem", 24, 22)).toEqual({ points: 2, tone: "better" });
    expect(versusOf("rem", 20, 22)).toEqual({ points: -2, tone: "worse" });
    expect(versusOf("awake", 2, 4)).toEqual({ points: -2, tone: "better" });
    expect(versusOf("awake", 5, 3)).toEqual({ points: 2, tone: "worse" });
    expect(versusOf("light", 60, 50)).toEqual({ points: 10, tone: "plain" });
    expect(versusOf("rem", 22.4, 21.6)).toEqual({ points: 0, tone: "plain" });
    expect(versusOf("rem", undefined, 21)).toBeNull();
  });
});

describe("the rows of REM, light and awake", () => {
  const history = [
    night(8, { remSeconds: 3000, awakeSeconds: 900 }),
    night(7, { remSeconds: 3000, awakeSeconds: 900 }),
    night(6, { remSeconds: 3000, awakeSeconds: 900 }),
    night(5, null),
    night(4, { remSeconds: 3000, awakeSeconds: 900 }),
    night(3, { remSeconds: 3000, awakeSeconds: 900 }),
    night(2, { remSeconds: 3000, awakeSeconds: 900 }),
    night(1, { remSeconds: 3000, awakeSeconds: 900 }),
    night(0, { remSeconds: 6000, awakeSeconds: 300 }),
  ];

  it("give each stage its value, its share against the 30-night average, and a best only where more or less is better", () => {
    const rows = stageRowsOf(history, history, TODAY, english);

    expect(
      rows.map(({ label, value, share, versus, best }) => [
        label,
        value,
        share,
        versus,
        best,
      ]),
    ).toEqual([
      [
        "REM",
        "1 h 40",
        "23%",
        { text: "+9 vs 8 n", tone: "better" },
        "best in 9 nights",
      ],
      [
        "Light",
        "4 h 00",
        "55%",
        { text: "−5 vs 8 n", tone: "plain" },
        undefined,
      ],
      [
        "Awake",
        "5 min",
        "1%",
        { text: "−2 vs 8 n", tone: "better" },
        "best in 9 nights",
      ],
    ]);
    expect(rows[1]?.box).toEqual({
      lead: "Last 9 nights",
      value: "Avg 4 h · 8 n",
      detail: "Longest 4 h, Tue 10 Nov · Shortest 4 h, Tue 10 Nov",
    });
  });

  it("draw the minutes of the last 7 nights up to the night shown, that night full and a night not recorded empty", () => {
    const [rem] = stageRowsOf(history, history, TODAY, english);

    expect(rem?.barsLabel).toBe("REM, last 7 nights");
    expect(
      rem?.bars.map(({ title, seconds, current }) => [title, seconds, current]),
    ).toEqual([
      ["Thu 12 Nov", 3000, false],
      ["Fri 13 Nov", null, false],
      ["Sat 14 Nov", 3000, false],
      ["Sun 15 Nov", 3000, false],
      ["Mon 16 Nov", 3000, false],
      ["Tue 17 Nov", 3000, false],
      ["Wed 18 Nov", 6000, true],
    ]);
    expect(rem?.bars[1]?.valueText).toBe("Not recorded");

    const [earlier] = stageRowsOf(
      history,
      history,
      addDays(TODAY, -2),
      english,
    );
    expect(earlier?.bars.at(-1)).toMatchObject({
      title: "Mon 16 Nov",
      current: true,
    });
  });

  it("speak French", () => {
    const [rem] = stageRowsOf(history, history, TODAY, french);

    expect(rem?.versus?.text).toBe("+9 face à 8 n");
    expect(rem?.best).toBe("record en 9 nuits");
  });
});
