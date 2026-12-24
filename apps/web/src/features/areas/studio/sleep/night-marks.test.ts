import type { DayMark } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { wordingOf } from "../../../../style";
import {
  MARKER_PRIORITY,
  dayANightStartsOn,
  nightMarksOf,
  reasonsOf,
} from "./night-marks";

const english = wordingOf("en");
const french = wordingOf("fr");

function mark(date: string, overrides: Partial<DayMark> = {}): DayMark {
  return {
    date,
    publicDays: [],
    dayOff: false,
    outings: 0,
    alcoholicDrinks: 0,
    ...overrides,
  };
}

const EVERY_REASON = mark("2026-12-24", {
  publicDays: [{ key: "christmas-eve", kind: "eve" }],
  dayOff: true,
  outings: 1,
  alcoholicDrinks: 3,
});

describe("the day of a night", () => {
  it("is the evening before waking, across a month and a year too", () => {
    expect(dayANightStartsOn("2026-12-26")).toBe("2026-12-25");
    expect(dayANightStartsOn("2026-12-01")).toBe("2026-11-30");
    expect(dayANightStartsOn("2027-01-01")).toBe("2026-12-31");
  });

  it("marks the night after the day, never the night before it", () => {
    const marks = nightMarksOf(
      ["2026-12-25", "2026-12-26", "2026-12-27"],
      [
        mark("2026-12-25", {
          publicDays: [{ key: "christmas-day", kind: "holiday" }],
        }),
      ],
      english,
    );

    expect([...marks.keys()]).toEqual(["2026-12-26"]);
    expect(marks.get("2026-12-26")).toEqual({
      marker: "star",
      reasons: ["Christmas"],
    });
  });
});

describe("the marker of a night", () => {
  it("follows the priority: holiday or eve, then day off, then outing, then drinks", () => {
    expect(MARKER_PRIORITY).toEqual(["star", "sun", "people", "glass"]);
    const markerOf = (overrides: Partial<DayMark>) =>
      nightMarksOf(
        ["2026-11-02"],
        [mark("2026-11-01", overrides)],
        english,
      ).get("2026-11-02")?.marker;

    expect(
      markerOf({
        alcoholicDrinks: 2,
        outings: 1,
        dayOff: true,
        publicDays: [{ key: "all-saints-day", kind: "holiday" }],
      }),
    ).toBe("star");
    expect(
      markerOf({ publicDays: [{ key: "new-years-eve", kind: "eve" }] }),
    ).toBe("star");
    expect(markerOf({ alcoholicDrinks: 2, outings: 1, dayOff: true })).toBe(
      "sun",
    );
    expect(markerOf({ alcoholicDrinks: 2, outings: 1 })).toBe("people");
    expect(markerOf({ alcoholicDrinks: 1 })).toBe("glass");
    expect(markerOf({})).toBeUndefined();
  });

  it("lists every reason with its name, in the same order", () => {
    expect(reasonsOf(EVERY_REASON, english).map(({ text }) => text)).toEqual([
      "Christmas Eve",
      "Day off",
      "Outing",
      "3 drinks",
    ]);
    expect(
      reasonsOf(
        mark("2026-12-31", {
          publicDays: [{ key: "new-years-eve", kind: "eve" }],
          outings: 2,
          alcoholicDrinks: 1,
        }),
        english,
      ).map(({ text }) => text),
    ).toEqual(["New Year's Eve", "2 outings", "1 drink"]);
  });

  it("names every reason in French", () => {
    expect(reasonsOf(EVERY_REASON, french).map(({ text }) => text)).toEqual([
      "Réveillon de Noël",
      "Congé",
      "Sortie",
      "3 verres",
    ]);
    expect(
      reasonsOf(
        mark("2027-03-29", {
          publicDays: [{ key: "easter-monday", kind: "holiday" }],
          outings: 2,
          alcoholicDrinks: 1,
        }),
        french,
      ).map(({ text }) => text),
    ).toEqual(["Lundi de Pâques", "2 sorties", "1 verre"]);
    expect(
      french.messages.studioSleepTabs.lastNight.reasons.publicDays[
        "new-years-eve"
      ],
    ).toBe("Réveillon du Nouvel An");
  });

  it("names the twelve public days in both languages", () => {
    for (const wording of [english, french]) {
      const names = Object.values(
        wording.messages.studioSleepTabs.lastNight.reasons.publicDays,
      );
      expect(names).toHaveLength(12);
      expect(new Set(names).size).toBe(12);
    }
  });
});
