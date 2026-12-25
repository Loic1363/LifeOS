import type { GarminDay } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  emptyGarminDay,
  garminNight,
} from "../../../../../test/fake-garmin-api";
import { addDays } from "../../../../data";
import { wordingOf } from "../../../../style";
import {
  HOURS_SCALE_TOP,
  hoursAndScoresOf,
  SCORE_SCALE_TOP,
  scoreWeeksOf,
} from "./last-night-bars";
import { scoreMarkOf } from "./sleep-matrices";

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

const nightsBack = (count: number): readonly GarminDay[] =>
  Array.from({ length: count }, (_, index) => night(count - 1 - index));

const endingWith = (
  count: number,
  last: Parameters<typeof garminNight>[0],
): readonly GarminDay[] =>
  [...nightsBack(count).slice(1), night(0, last)].map((day, index, all) =>
    index === all.length - 1 ? day : night(all.length - 1 - index),
  );

describe("the colour of a bar", () => {
  it("is the level of the night's score, with the bands of the matrix, and the grey of No score without one", () => {
    expect([59, 60, 79, 80, 89, 90, 100, null].map(scoreMarkOf)).toEqual([
      "sleep-one",
      "sleep-two",
      "sleep-two",
      "sleep-three",
      "sleep-three",
      "sleep-four",
      "sleep-four",
      "zero",
    ]);
  });
});

describe("hours and score per night", () => {
  it("draws the last 14 nights on a scale of 0 to 10 hours, each coloured by its score", () => {
    const chart = hoursAndScoresOf(
      endingWith(19, { score: 47, totalSeconds: 34_200 }),
      TODAY,
      null,
      english,
    );

    expect(chart.title).toBe("Hours and score per night");
    expect(chart.scaleTop).toBe(HOURS_SCALE_TOP);
    expect(chart.bars).toHaveLength(14);
    expect(chart.bars.at(-1)).toEqual({
      key: TODAY,
      title: "Wed 18 Nov",
      value: 9.5,
      mark: "sleep-one",
      valueLabel: "9.5",
      label: "18",
      strong: true,
      valueText: "9.5 h",
      detail: "score 47",
    });
    expect(chart.bars.filter(({ strong }) => strong)).toHaveLength(1);
  });

  it("writes the hours with one decimal, a whole number of hours included", () => {
    const chart = hoursAndScoresOf(
      [night(0, { totalSeconds: 28_800 })],
      TODAY,
      null,
      english,
    );

    expect(chart.bars[0]).toMatchObject({
      valueLabel: "8.0",
      valueText: "8.0 h",
    });
  });

  it("greys a night without a score and leaves an empty slot for a night not recorded", () => {
    const chart = hoursAndScoresOf(
      [night(2, null), night(1, { score: null }), night(0)],
      TODAY,
      null,
      english,
    );

    expect(chart.bars[0]).toMatchObject({
      value: null,
      mark: "missing",
      valueLabel: "",
      label: "16",
      valueText: "Not recorded",
      detail: undefined,
    });
    expect(chart.bars[1]).toMatchObject({
      value: 7.2,
      mark: "zero",
      valueLabel: "7.2",
      detail: "no score",
    });
  });

  it("draws the nightly goal with its value, and no goal while none is set", () => {
    const nights = nightsBack(3);

    expect(hoursAndScoresOf(nights, TODAY, 480, english).goal).toEqual({
      value: 8,
      label: "8 h",
    });
    expect(hoursAndScoresOf(nights, TODAY, 465, english).goal).toEqual({
      value: 7.75,
      label: "7.75 h",
    });
    expect(hoursAndScoresOf(nights, TODAY, null, english).goal).toBeUndefined();
  });

  it("bolds the night chosen, not the last one, when another night is shown", () => {
    const chart = hoursAndScoresOf(
      nightsBack(5),
      addDays(TODAY, -2),
      null,
      english,
    );

    expect(chart.bars.map(({ strong }) => strong)).toEqual([
      false,
      false,
      true,
      false,
      false,
    ]);
  });

  it("speaks French", () => {
    const chart = hoursAndScoresOf(
      [night(1, { score: null }), night(0, { totalSeconds: 34_200 })],
      TODAY,
      450,
      french,
    );

    expect(chart.title).toBe("Heures et score par nuit");
    expect(
      chart.bars.map(({ valueText, detail }) => [valueText, detail]),
    ).toEqual([
      ["7,2\u00a0h", "sans score"],
      ["9,5\u00a0h", "score 78"],
    ]);
    expect(chart.goal?.label).toBe("7,5\u00a0h");
  });
});

describe("score per week", () => {
  it("lists the last 6 weeks with their average score on a scale of 0 to 100, the current one last", () => {
    const chart = scoreWeeksOf(endingWith(40, { score: 60 }), TODAY, english);

    expect(chart.scaleTop).toBe(SCORE_SCALE_TOP);
    expect(chart.rows.map(({ label }) => label)).toEqual([
      "W42",
      "W43",
      "W44",
      "W45",
      "W46",
      "W47",
    ]);
    expect(chart.rows.at(-1)).toEqual({
      key: "2026-W47",
      label: "W47",
      value: 72,
      valueLabel: "72",
      current: true,
      title: "W47 · in progress",
      valueText: "avg score 72",
    });
    expect(chart.rows[0]).toMatchObject({
      current: false,
      title: "W42",
      valueText: "avg score 78",
    });
  });

  it("leaves the track empty for a week without a score", () => {
    const chart = scoreWeeksOf([night(0, { score: null })], TODAY, english);

    expect(chart.rows[0]).toMatchObject({
      value: null,
      valueLabel: "–",
      valueText: "No score",
    });
  });

  it("speaks French", () => {
    const chart = scoreWeeksOf(nightsBack(3), TODAY, french);

    expect(chart.title).toBe("Score par semaine");
    expect(chart.rows.at(-1)).toMatchObject({
      label: "S47",
      title: "S47 · en cours",
      valueText: "score moyen 78",
    });
  });
});
