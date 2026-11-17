import { describe, expect, it } from "vitest";
import { NO_DATA, NO_TARGET, measured } from "./trait.js";
import { hoursText, traitSentence } from "./trait-wording.js";

describe("hoursText", () => {
  it("writes hours and minutes", () => {
    expect(hoursText(6.6667)).toBe("6 h 40");
    expect(hoursText(7)).toBe("7 h");
    expect(hoursText(6.05)).toBe("6 h 03");
  });
});

describe("traitSentence", () => {
  it("states sleep with its average and the next threshold", () => {
    expect(traitSentence("sleep", 1, measured(6.6667, 6, 7))).toEqual({
      state: "light shadows",
      figure: "6 h 40 average",
      next: "gone from 7 h",
      notice: null,
    });
    expect(traitSentence("sleep", 0, measured(5.5, 6, 7)).next).toBe(
      "lighter from 6 h",
    );
    expect(traitSentence("sleep", 2, measured(7.5, 6, 7)).next).toBe(
      "holds above 7 h",
    );
  });

  it("states weight with the kilograms lost of the journey", () => {
    expect(traitSentence("weight", 1, measured(10.5, 10.5, 21))).toEqual({
      state: "middle silhouette",
      figure: "10.5 of 31.5 kg lost",
      next: "leaner from 21 kg lost",
      notice: null,
    });
    expect(traitSentence("weight", 0, measured(-1.2, 10.5, 21)).figure).toBe(
      "0 of 31.5 kg lost",
    );
  });

  it("states activity, social and gym per week", () => {
    expect(traitSentence("activity", 2, measured(19.04, 5, 15))).toMatchObject({
      state: "brisk walk",
      figure: "19 km a week",
      next: "holds above 15 km",
    });
    expect(traitSentence("social", 2, measured(2, 0.5, 1.5))).toMatchObject({
      state: "upright and open",
      figure: "2 outings a week",
      next: "holds above 1.5 a week",
    });
    expect(traitSentence("social", 0, measured(0.25, 0.5, 1.5))).toMatchObject({
      state: "hunched",
      figure: "0.25 outings a week",
      next: "neutral from 0.5 a week",
    });
    expect(traitSentence("gym", 1, measured(1, 1, 2.5))).toMatchObject({
      state: "arms taking shape",
      figure: "1 session a week",
      next: "defined from 2.5 a week",
    });
  });

  it("states learning with its two states", () => {
    expect(traitSentence("learning", 0, measured(1.5, 2, 2))).toMatchObject({
      state: "no glasses",
      figure: "1.5 learning days a week",
      next: "on from 2 days a week",
    });
    expect(traitSentence("learning", 1, measured(4, 2, 2))).toMatchObject({
      state: "glasses on",
      next: "stays on from 2 days a week",
    });
  });

  it("says no data and no target with the state that is kept", () => {
    expect(traitSentence("sleep", 2, NO_DATA)).toEqual({
      state: "rested eyes",
      figure: null,
      next: null,
      notice: "No data",
    });
    expect(traitSentence("weight", 1, NO_TARGET)).toMatchObject({
      state: "middle silhouette",
      notice: "No target",
    });
  });
});
