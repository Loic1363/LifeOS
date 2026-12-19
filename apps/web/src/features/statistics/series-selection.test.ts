import { STATISTICS_SERIES } from "@lifeos/contracts";
import { englishWording } from "../../style";
import { describe, expect, it } from "vitest";
import { seriesGroups, SERIES_IN_ORDER } from "./series-catalogue";
import {
  MAIN_SERIES,
  SERIES_PRESETS,
  presetOf,
  presetSeries,
  selectedSeriesOf,
  selectionText,
  toggledSeries,
} from "./series-selection";

describe("the catalogue", () => {
  it("holds every series once, in the order of the sidebar, then mood and energy", () => {
    expect(seriesGroups(englishWording).map(({ label }) => label)).toEqual([
      "Body",
      "Sleep",
      "Activity",
      "Heart",
      "Drinks",
      "Social",
      "Learning",
      "Gym",
      "Mood and energy",
    ]);
    expect([...SERIES_IN_ORDER].sort()).toEqual([...STATISTICS_SERIES].sort());
  });

  it("gives each series of an area its own line, whatever is switched on", () => {
    for (const { series } of seriesGroups(englishWording)) {
      expect(new Set(series.map(({ pattern }) => pattern)).size).toBe(
        series.length,
      );
    }
    expect(
      seriesGroups(englishWording)[1]?.series.map(({ pattern }) => pattern),
    ).toEqual([
      "solid",
      "dashed",
      "dotted",
      "dashDotted",
      "shortDashed",
      "dotDotDashed",
    ]);
  });
});

describe("the presets", () => {
  it("together reach every series but the phases after deep sleep, which All adds", () => {
    const named = SERIES_PRESETS.filter(
      ({ key }) => !["main", "all", "none"].includes(key),
    ).flatMap(({ series }) => series);

    expect([...named, "lightSleep", "remSleep", "awakeTime"].sort()).toEqual(
      [...STATISTICS_SERIES].sort(),
    );
    expect([...presetSeries("all")].sort()).toEqual(
      [...STATISTICS_SERIES].sort(),
    );
  });

  it("start with five solid lines of five areas", () => {
    const entries = seriesGroups(englishWording)
      .flatMap(({ series }) => series)
      .filter(({ key }) => MAIN_SERIES.includes(key));

    expect(entries).toHaveLength(5);
    expect(new Set(entries.map(({ area }) => area)).size).toBe(5);
    expect(entries.every(({ pattern }) => pattern === "solid")).toBe(true);
  });
});

describe("the selection in the address", () => {
  it("is empty for Main, a word for All and None, names otherwise", () => {
    expect(selectionText(MAIN_SERIES)).toBeNull();
    expect(selectionText(presetSeries("all"))).toBe("all");
    expect(selectionText([])).toBe("none");
    expect(selectionText(["mood", "weight"])).toBe("weight,mood");
  });

  it("comes back as it was written", () => {
    for (const { series } of SERIES_PRESETS) {
      expect(selectedSeriesOf(selectionText(series))).toEqual(series);
    }
    expect(selectedSeriesOf("mood,nothing,weight,mood")).toEqual([
      "weight",
      "mood",
    ]);
    expect(selectedSeriesOf("nothing")).toEqual(MAIN_SERIES);
    expect(selectedSeriesOf("")).toEqual(MAIN_SERIES);
  });

  it("switches one series on in its place, or off", () => {
    const more = toggledSeries(MAIN_SERIES, "deepSleep");

    expect(more).toEqual([
      "weight",
      "sleepScore",
      "deepSleep",
      "steps",
      "restingHeartRate",
      "alcoholicDrinks",
    ]);
    expect(presetOf(more)).toBe("custom");
    expect(presetOf(toggledSeries(more, "deepSleep"))).toBe("main");
  });
});
