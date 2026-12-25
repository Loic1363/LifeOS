import type { GarminDay } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  emptyGarminDay,
  garminNight,
} from "../../../../../test/fake-garmin-api";
import { addDays } from "../../../../data";
import { wordingOf } from "../../../../style";
import { sleepAveragesOf } from "../recent-averages";
import {
  hoursHeaderOf,
  nightStripOf,
  recordsFigureOf,
  stripMarkOf,
} from "./duration-figures";
import { hoursKeyOf } from "./sleep-matrices";

const TODAY = "2026-11-18";
const english = wordingOf("en");
const french = wordingOf("fr");
const MINUTE = 60;
const HOUR = 3600;

function night(back: number, minutes: number | null): GarminDay {
  const date = addDays(TODAY, -back);
  return {
    ...emptyGarminDay(date),
    sleep:
      minutes === null
        ? null
        : garminNight({
            startLocal: `${addDays(date, -1)}T22:45:00`,
            endLocal: `${date}T06:19:00`,
            totalSeconds: minutes * MINUTE,
          }),
  };
}

const nightsOf = (minutes: readonly (number | null)[]): readonly GarminDay[] =>
  minutes.map((each, index) => night(minutes.length - 1 - index, each));

describe("the 30-night strip", () => {
  it("is green for a night at the goal, and deeper coral levels the further below it", () => {
    const goal = 8 * HOUR;

    expect(
      [480, 500, 479, 451, 450, 421, 420, 391, 390, 300].map((minutes) =>
        stripMarkOf(minutes * MINUTE, goal),
      ),
    ).toEqual([
      "goal-met",
      "goal-met",
      "short-one",
      "short-one",
      "short-two",
      "short-two",
      "short-three",
      "short-three",
      "short-four",
      "short-four",
    ]);
    expect(stripMarkOf(null, goal)).toBe("missing");
  });

  it("uses only the coral levels of the hours, as the matrix does, without a goal", () => {
    expect(
      [300, 360, 420, 480, 600].map((minutes) =>
        stripMarkOf(minutes * MINUTE, null),
      ),
    ).toEqual([
      "sleep-one",
      "sleep-two",
      "sleep-three",
      "sleep-four",
      "sleep-four",
    ]);
  });

  it("names the goal, counts the nights at it and gives the 7-night gap to it", () => {
    const strip = nightStripOf(
      nightsOf([480, 420, null, 400, 400, 400, 400, 400, 400]),
      480,
      english,
    );

    expect(strip.line).toBe("Last 9 nights against your 8 h goal");
    expect(strip.bars.map(({ mark }) => mark)).toEqual([
      "goal-met",
      "short-three",
      "missing",
      "short-three",
      "short-three",
      "short-three",
      "short-three",
      "short-three",
      "short-three",
    ]);
    expect(strip.bars[0]).toEqual({
      key: "2026-11-10",
      title: "Tue 10 Nov",
      mark: "goal-met",
      valueText: "8 h",
    });
    expect(strip.bars[2]?.valueText).toBe("Not recorded");
    expect(strip.foot).toEqual([
      { key: "at-goal", figure: "1", words: "at goal", tone: "green" },
      { key: "gap", figure: "−1 h 20 min", words: "a night", tone: "coral" },
    ]);
  });

  it("says Last 30 nights and No target without a goal", () => {
    const strip = nightStripOf(nightsOf([480, 420]), null, english);

    expect(strip.line).toBe("Last 2 nights");
    expect(strip.foot).toEqual([
      { key: "no-target", figure: "", words: "No target", tone: "neutral" },
    ]);
  });

  it("speaks French", () => {
    const strip = nightStripOf(nightsOf([500, 470]), 480, french);

    expect(strip.line).toBe(
      "Les 2 nuits dernières face à votre objectif de 8\u00a0h",
    );
    expect(strip.foot.map(({ figure, words }) => [figure, words])).toEqual([
      ["1", "à l’objectif"],
      ["+5\u00a0min", "par nuit"],
    ]);
  });
});

describe("the last 30 nights", () => {
  it("gives the average, then the longest and shortest nights with their dates on a scale of 0 to 9 hours, the average marked", () => {
    const nights = nightsOf([540, 600, null, 300, 420]);
    const cappedAt9Hours = 7.5;
    const figure = recordsFigureOf(
      nights,
      sleepAveragesOf(nights).asleep,
      english,
    );

    expect(figure.title).toBe("Last 5 nights");
    expect(figure.average).toEqual({
      label: "Average",
      note: "4 n",
      slots: [
        { value: "7", unit: "h" },
        { value: "30", unit: "min" },
      ],
    });
    expect(figure.records).toEqual([
      {
        key: "longest",
        label: "Longest",
        date: "Sun 15 Nov",
        slots: [
          { value: "10", unit: "h" },
          { value: "00", unit: "min" },
        ],
        share: 1,
        tone: "bright",
      },
      {
        key: "shortest",
        label: "Shortest",
        date: "Tue 17 Nov",
        slots: [
          { value: "5", unit: "h" },
          { value: "00", unit: "min" },
        ],
        share: 5 / 9,
        tone: "deep",
      },
    ]);
    expect(figure.averageShare).toBeCloseTo(cappedAt9Hours / 9, 6);
    expect(figure.averageLead).toBe("5-night average");
    expect(figure.averageValue).toBe("7 h 30");
  });
});

describe("the header of Hours every night", () => {
  it("reveals the average, the longest night and the 7-night average, with the real night counts", () => {
    const nights = nightsOf([
      ...Array.from({ length: 27 }, () => 420),
      482,
      null,
      400,
    ]);
    const header = hoursHeaderOf(
      nights,
      sleepAveragesOf(nights).asleep,
      english,
    );

    expect(
      header.figures.map(({ label, value, note }) => [label, value, note]),
    ).toEqual([
      ["avg", "7 h 01", "29 n"],
      ["longest", "8 h 02", undefined],
      ["6 n", "7 h 07", undefined],
    ]);
    expect(header.spoken).toEqual([
      "Avg 7 h 1 min · 29 of 30 n",
      "Longest 8 h 2 min",
      "7 nights: avg 7 h 7 min, 6 of 7 recorded",
    ]);
  });

  it("keys the four hour levels and the nights not recorded", () => {
    expect(
      hoursKeyOf(english).map(({ marks, label }) => [marks, label]),
    ).toEqual([
      [["sleep-one"], "Under 6 h"],
      [["sleep-two"], "6 to 7 h"],
      [["sleep-three"], "7 to 8 h"],
      [["sleep-four"], "8 h and over"],
      [["missing"], "Not recorded"],
    ]);
    expect(hoursKeyOf(french).map(({ label }) => label)).toEqual([
      "Moins de 6\u00a0h",
      "6 à 7\u00a0h",
      "7 à 8\u00a0h",
      "8\u00a0h et plus",
      "Non enregistrée",
    ]);
  });
});
