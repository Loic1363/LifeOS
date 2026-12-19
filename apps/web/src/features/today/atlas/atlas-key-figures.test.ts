import type { AlcoholFreeStretchResponse } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import type { KpiCardProps } from "../../../ui";
import {
  alcoholFreeFigure,
  measuredFigures,
  shortDuration,
  stretchFigure,
} from "./atlas-key-figures";
import { englishWording } from "../../../style";

const NOW = new Date("2026-12-03T12:00:00.000Z");

function parts(
  days: number,
  hours: number,
  minutes: number,
  months = 0,
): {
  months: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
} {
  return { months, days, hours, minutes, seconds: 42 };
}

function counting(
  currentStretchStart: string,
  longestStretch: { start: string; end: string | null },
): AlcoholFreeStretchResponse {
  return {
    state: "counting",
    currentStretchStart,
    countedFrom: "last_drink",
    lastDrinkDay: "2026-11-24",
    longestStretch,
  };
}

describe("the figure of a stretch", () => {
  it("shows days and hours as the figure and the minutes as its unit, never the seconds", () => {
    expect(stretchFigure(parts(6, 4, 12), englishWording)).toEqual({
      value: "6 d 4 h",
      unit: "12 min",
    });
    expect(stretchFigure(parts(8, 0, 5), englishWording)).toEqual({
      value: "8 d 0 h",
      unit: "5 min",
    });
  });

  it("shows months, days and hours after a month", () => {
    expect(stretchFigure(parts(3, 4, 10, 1), englishWording)).toEqual({
      value: "1 mo 3 d",
      unit: "4 h",
    });
  });

  it("shows hours and minutes under a day, and the minutes alone under an hour", () => {
    expect(stretchFigure(parts(0, 4, 12), englishWording)).toEqual({
      value: "4 h",
      unit: "12 min",
    });
    expect(stretchFigure(parts(0, 0, 12), englishWording)).toEqual({
      value: "12 min",
    });
    expect(stretchFigure(parts(0, 0, 0), englishWording)).toEqual({
      value: "0 min",
    });
  });

  it("gives a duration with its two largest units", () => {
    expect(shortDuration(parts(3, 1, 48), englishWording)).toBe("3 d 1 h");
    expect(shortDuration(parts(0, 3, 5), englishWording)).toBe("3 h 5 min");
    expect(shortDuration(parts(0, 0, 12), englishWording)).toBe("12 min");
  });
});

describe("alcoholFreeFigure", () => {
  it("counts the running stretch and the time left to beat the record", () => {
    const figure = alcoholFreeFigure(
      counting("2026-11-27T07:48:00.000Z", {
        start: "2026-08-01T00:00:00.000Z",
        end: "2026-08-10T06:00:00.000Z",
      }),
      NOW,
      englishWording,
    );

    expect(figure).toEqual({
      label: "Alcohol-free for",
      marker: "drinks",
      value: "6 d 4 h",
      unit: "12 min",
      comparison: "3 d 1 h to beat your record",
    });
  });

  it("says when the running stretch is the record", () => {
    expect(
      alcoholFreeFigure(
        counting("2026-11-24T14:23:00.000Z", {
          start: "2026-11-24T14:23:00.000Z",
          end: null,
        }),
        NOW,
        englishWording,
      ).comparison,
    ).toBe("Your longest stretch yet");
  });

  it("says when less than a minute is left", () => {
    expect(
      alcoholFreeFigure(
        counting("2026-12-03T11:00:00.000Z", {
          start: "2026-10-01T00:00:00.000Z",
          end: "2026-10-01T01:00:30.000Z",
        }),
        NOW,
        englishWording,
      ).comparison,
    ).toBe("Under a minute to beat your record");
  });

  it("waits for the stretch, and says when no drink was logged", () => {
    expect(alcoholFreeFigure(undefined, NOW, englishWording)).toEqual({
      label: "Alcohol-free for",
      marker: "drinks",
      value: "–",
    });
    expect(
      alcoholFreeFigure({ state: "no_data" }, NOW, englishWording),
    ).toEqual({
      label: "Alcohol-free for",
      marker: "drinks",
      value: "–",
      placeholder: "No drink logged yet",
    });
  });
});

describe("measuredFigures", () => {
  it("keeps weight, sleep score, steps and resting heart rate in that order, without the alcohol of the week and the streak", () => {
    const kpis: readonly KpiCardProps[] = [
      { label: "Weight", value: "92.4", marker: "body" },
      { label: "Sleep score", value: "71", marker: "sleep" },
      { label: "Steps", value: "8,140", marker: "activity" },
      { label: "Resting heart rate", value: "61", marker: "heart" },
      { label: "Alcohol this week", value: "0", marker: "drinks" },
      { label: "Streak", value: "12", marker: "neutral" },
    ];

    expect(
      measuredFigures([...kpis].reverse()).map(({ area, kpi }) => [
        area,
        kpi.label,
      ]),
    ).toEqual([
      ["body", "Weight"],
      ["sleep", "Sleep score"],
      ["activity", "Steps"],
      ["heart", "Resting heart rate"],
    ]);
  });
});
