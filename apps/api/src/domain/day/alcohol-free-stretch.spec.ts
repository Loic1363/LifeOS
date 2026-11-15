import { describe, expect, it } from "vitest";
import {
  ALCOHOL_FREE_STRETCH_STATES,
  alcoholFreeStretch,
} from "./alcohol-free-stretch.js";

const NOW = new Date("2026-11-13T20:40:08Z");

function at(text: string): Date {
  return new Date(text);
}

describe("alcoholFreeStretch", () => {
  it("has no data when no alcoholic drink exists", () => {
    expect(alcoholFreeStretch([], NOW)).toEqual({ state: "no_data" });
  });

  it("starts the current stretch at the latest drink", () => {
    const stretch = alcoholFreeStretch(
      [
        at("2026-11-07T22:00:00Z"),
        at("2026-11-13T15:28:00Z"),
        at("2026-11-12T19:00:00Z"),
      ],
      NOW,
    );

    expect(stretch).toMatchObject({
      state: "counting",
      currentStretchStart: at("2026-11-13T15:28:00Z"),
    });
  });

  it("gives the longest gap between two consecutive drinks with its start and end", () => {
    const stretch = alcoholFreeStretch(
      [
        at("2026-10-03T21:00:00Z"),
        at("2026-10-06T16:00:00Z"),
        at("2026-10-24T20:00:00Z"),
        at("2026-11-07T22:00:00Z"),
        at("2026-11-13T15:28:00Z"),
      ],
      NOW,
    );

    expect(stretch).toEqual({
      state: "counting",
      currentStretchStart: at("2026-11-13T15:28:00Z"),
      longestStretch: {
        start: at("2026-10-06T16:00:00Z"),
        end: at("2026-10-24T20:00:00Z"),
      },
    });
  });

  it("gives the current stretch without an end when it holds the record", () => {
    const stretch = alcoholFreeStretch(
      [
        at("2026-10-01T20:00:00Z"),
        at("2026-10-05T20:00:00Z"),
        at("2026-10-20T20:00:00Z"),
      ],
      NOW,
    );

    expect(stretch).toEqual({
      state: "counting",
      currentStretchStart: at("2026-10-20T20:00:00Z"),
      longestStretch: { start: at("2026-10-20T20:00:00Z"), end: null },
    });
  });

  it("gives the current stretch as the record after a single drink", () => {
    expect(alcoholFreeStretch([at("2026-11-13T15:28:00Z")], NOW)).toEqual({
      state: "counting",
      currentStretchStart: at("2026-11-13T15:28:00Z"),
      longestStretch: { start: at("2026-11-13T15:28:00Z"), end: null },
    });
  });

  it("keeps an ended record until the current stretch is strictly longer", () => {
    const drinks = [at("2026-11-01T12:00:00Z"), at("2026-11-03T12:00:00Z")];
    const exactlyAsLong = at("2026-11-05T12:00:00Z");
    const oneSecondLonger = at("2026-11-05T12:00:01Z");

    expect(alcoholFreeStretch(drinks, exactlyAsLong)).toMatchObject({
      longestStretch: {
        start: at("2026-11-01T12:00:00Z"),
        end: at("2026-11-03T12:00:00Z"),
      },
    });
    expect(alcoholFreeStretch(drinks, oneSecondLonger)).toMatchObject({
      longestStretch: { start: at("2026-11-03T12:00:00Z"), end: null },
    });
  });

  it("gives the most recent of two gaps of the same length", () => {
    const stretch = alcoholFreeStretch(
      [
        at("2026-11-01T12:00:00Z"),
        at("2026-11-03T12:00:00Z"),
        at("2026-11-04T12:00:00Z"),
        at("2026-11-06T12:00:00Z"),
      ],
      at("2026-11-06T13:00:00Z"),
    );

    expect(stretch).toMatchObject({
      longestStretch: {
        start: at("2026-11-04T12:00:00Z"),
        end: at("2026-11-06T12:00:00Z"),
      },
    });
  });

  it("counts two drinks at the same instant as no gap", () => {
    const stretch = alcoholFreeStretch(
      [at("2026-11-13T15:28:00Z"), at("2026-11-13T15:28:00Z")],
      at("2026-11-13T15:28:00Z"),
    );

    expect(stretch).toEqual({
      state: "counting",
      currentStretchStart: at("2026-11-13T15:28:00Z"),
      longestStretch: {
        start: at("2026-11-13T15:28:00Z"),
        end: at("2026-11-13T15:28:00Z"),
      },
    });
  });

  it("never starts a stretch in the future", () => {
    const stretch = alcoholFreeStretch(
      [at("2026-11-10T20:00:00Z"), at("2026-11-13T23:00:00Z")],
      NOW,
    );

    expect(stretch).toMatchObject({
      currentStretchStart: NOW,
      longestStretch: { start: at("2026-11-10T20:00:00Z"), end: NOW },
    });
  });

  it("measures gaps in elapsed time over the change of March", () => {
    const noonToNoonOverTheChange = [
      at("2026-03-28T11:00:00Z"),
      at("2026-03-29T10:00:00Z"),
    ];
    const stretch = alcoholFreeStretch(
      [...noonToNoonOverTheChange, at("2026-03-30T09:30:00Z")],
      at("2026-03-30T10:00:00Z"),
    );

    expect(stretch).toMatchObject({
      longestStretch: {
        start: at("2026-03-29T10:00:00Z"),
        end: at("2026-03-30T09:30:00Z"),
      },
    });
  });

  it("measures gaps in elapsed time over the change of October", () => {
    const stretch = alcoholFreeStretch(
      [
        at("2026-10-24T10:00:00Z"),
        at("2026-10-25T11:00:00Z"),
        at("2026-10-26T11:30:00Z"),
      ],
      at("2026-10-26T12:00:00Z"),
    );

    expect(stretch).toMatchObject({
      longestStretch: {
        start: at("2026-10-24T10:00:00Z"),
        end: at("2026-10-25T11:00:00Z"),
      },
    });
  });

  it("names its two states", () => {
    expect(ALCOHOL_FREE_STRETCH_STATES).toEqual(["no_data", "counting"]);
  });
});
